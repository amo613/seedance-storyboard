"use client";

import { useCallback, useRef } from "react";
import { useStoryboardStore } from "@/store/storyboardStore";
import { useHistoryStore } from "@/store/historyStore";
import type { GenerationRequest, StoryboardScene, HistoryItem } from "@/lib/types";

const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = 120;

// ── DB helpers (fire-and-forget client→server persists) ───────────────────────
async function dbPatch(id: string, fields: Record<string, unknown>) {
  try {
    await fetch(`/api/scenes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
  } catch (e) {
    console.error("[db] patch failed for", id, e);
  }
}

// ── Frame chaining ─────────────────────────────────────────────────────────────
async function extractAndChainFrame(
  completedScene: StoryboardScene,
  nextScene: StoryboardScene,
  updateScene: (id: string, patch: Partial<StoryboardScene>) => void
) {
  const videoUrl = completedScene.videoUrl;
  if (!videoUrl) return;

  console.log(
    `[chain] Extracting last frame of "${completedScene.name}" → first frame of "${nextScene.name}"`
  );

  try {
    const res = await fetch("/api/extract-frame", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoUrl }),
    });

    const data = await res.json();

    if (!res.ok || !data.base64) {
      throw new Error(data.error ?? "No base64 returned");
    }

    const patch: Partial<StoryboardScene> = {
      firstFrameBase64: data.base64,
      firstFramePreview: data.base64,
    };
    updateScene(nextScene.id, patch);
    await dbPatch(nextScene.id, {
      first_frame_b64: data.base64,
      first_frame_pre: data.base64,
    });

    console.log(
      `[chain] ✓ Frame chained — seek=${data.seekTo?.toFixed(3)}s / ${data.duration?.toFixed(3)}s`
    );
  } catch (err) {
    console.error("[chain] ✗ Frame extraction FAILED:", err);
    updateScene(nextScene.id, {
      error: `⚠️ Auto frame-chain failed: ${err instanceof Error ? err.message : String(err)}. Upload the last frame manually before generating.`,
    });
    await dbPatch(nextScene.id, {
      error: `Frame chain failed: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

// ── Main hook ─────────────────────────────────────────────────────────────────
export function useSceneGeneration() {
  const { updateScene, setIsGeneratingAll } = useStoryboardStore();
  const addToHistory = useHistoryStore((s) => s.addToHistory);
  const pollTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pollCounts = useRef<Record<string, number>>({});

  const stopPolling = useCallback((sceneId: string) => {
    if (pollTimers.current[sceneId]) {
      clearTimeout(pollTimers.current[sceneId]);
      delete pollTimers.current[sceneId];
    }
  }, []);

  const addSceneToHistory = useCallback(
    (sceneId: string, jobId: string, videoUrl: string) => {
      const scene = useStoryboardStore.getState().scenes.find((s) => s.id === sceneId);
      if (!scene) return;
      const item: HistoryItem = {
        id: jobId,
        prompt: scene.prompt,
        mode: scene.firstFrameBase64 ? "image" : "text",
        videoUrl,
        settings: scene.settings,
        timestamp: Date.now(),
        firstFrameBase64: scene.firstFrameBase64,
      };
      addToHistory(item);
    },
    [addToHistory]
  );

  // onDone resolves the Promise in generateScene — called after chaining completes
  const pollScene = useCallback(
    async (sceneId: string, jobId: string, pollingUrl?: string, onDone?: () => void) => {
      pollCounts.current[sceneId] = (pollCounts.current[sceneId] ?? 0) + 1;

      if (pollCounts.current[sceneId] > MAX_POLLS) {
        stopPolling(sceneId);
        const msg = "Timed out after 10 minutes";
        updateScene(sceneId, { status: "failed", error: msg });
        await dbPatch(sceneId, { status: "failed", error: msg });
        onDone?.();
        return;
      }

      try {
        const urlParam = pollingUrl ? `?url=${encodeURIComponent(pollingUrl)}` : "";
        const res = await fetch(`/api/poll/${jobId}${urlParam}`);
        const data = await res.json();

        if (data.status === "completed" && data.videoUrl) {
          stopPolling(sceneId);
          updateScene(sceneId, { status: "completed", videoUrl: data.videoUrl });
          await dbPatch(sceneId, { status: "completed", video_url: data.videoUrl });
          addSceneToHistory(sceneId, jobId, data.videoUrl);

          // Chain last frame → next scene, then signal done
          const allScenes = useStoryboardStore.getState().scenes;
          const idx = allScenes.findIndex((s) => s.id === sceneId);
          const nextScene = allScenes[idx + 1];
          if (nextScene) {
            await extractAndChainFrame(
              { ...allScenes[idx], videoUrl: data.videoUrl },
              nextScene,
              updateScene
            );
          }
          onDone?.();
          return;
        }

        if (data.status === "failed") {
          stopPolling(sceneId);
          const msg = data.error ?? "Generation failed on OpenRouter";
          updateScene(sceneId, { status: "failed", error: msg });
          await dbPatch(sceneId, { status: "failed", error: msg });
          onDone?.();
          return;
        }

        // Still pending — keep polling
        pollTimers.current[sceneId] = setTimeout(
          () => pollScene(sceneId, jobId, pollingUrl, onDone),
          POLL_INTERVAL_MS
        );
      } catch (err) {
        console.warn("[poll] network error, retrying:", err);
        pollTimers.current[sceneId] = setTimeout(
          () => pollScene(sceneId, jobId, pollingUrl, onDone),
          POLL_INTERVAL_MS
        );
      }
    },
    [stopPolling, updateScene, addSceneToHistory]
  );

  // Returns a Promise that resolves only when the scene is fully done (+ chained)
  const generateScene = useCallback(
    (scene: StoryboardScene): Promise<void> => {
      return new Promise(async (resolve) => {
        // Always read the freshest state for this scene ID — chaining may have
        // updated firstFrameBase64 after the caller's snapshot was taken.
        const fresh =
          useStoryboardStore.getState().scenes.find((s) => s.id === scene.id) ?? scene;

        if (!fresh.prompt.trim()) { resolve(); return; }

        stopPolling(fresh.id);
        pollCounts.current[fresh.id] = 0;

        updateScene(fresh.id, { status: "generating", error: undefined, videoUrl: undefined });
        await dbPatch(fresh.id, { status: "generating", error: null, video_url: null });

        const req: GenerationRequest = {
          mode: fresh.firstFrameBase64 ? "image" : "text",
          prompt: fresh.prompt,
          settings: fresh.settings,
          firstFrameBase64: fresh.firstFrameBase64,
          lastFrameBase64: fresh.lastFrameBase64,
          inputReferences: fresh.inputReferences,
        };

        console.log(`[generate] Scene "${fresh.name}"`, {
          mode: req.mode,
          hasFirstFrame: !!req.firstFrameBase64,
          hasLastFrame: !!req.lastFrameBase64,
          settings: req.settings,
          promptLength: req.prompt.length,
        });

        try {
          const res = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
          });
          const data = await res.json();

          if (!res.ok) {
            const msg = data.error ?? "API error";
            updateScene(fresh.id, { status: "failed", error: msg });
            await dbPatch(fresh.id, { status: "failed", error: msg });
            resolve();
            return;
          }

          // Rare: immediate completion (no polling needed)
          if (data.status === "completed" && data.videoUrl) {
            updateScene(fresh.id, { status: "completed", videoUrl: data.videoUrl });
            await dbPatch(fresh.id, { status: "completed", video_url: data.videoUrl });
            addSceneToHistory(fresh.id, data.generationId ?? fresh.id, data.videoUrl);

            const allScenes = useStoryboardStore.getState().scenes;
            const idx = allScenes.findIndex((s) => s.id === fresh.id);
            const nextScene = allScenes[idx + 1];
            if (nextScene) {
              await extractAndChainFrame(
                { ...allScenes[idx], videoUrl: data.videoUrl },
                nextScene,
                updateScene
              );
            }
            resolve();
            return;
          }

          if (data.generationId) {
            updateScene(fresh.id, {
              status: "pending",
              jobId: data.generationId,
              pollingUrl: data.pollingUrl,
            });
            await dbPatch(fresh.id, {
              status: "pending",
              job_id: data.generationId,
              polling_url: data.pollingUrl ?? null,
            });
            // Pass resolve as onDone — generateAll will await this
            pollScene(fresh.id, data.generationId, data.pollingUrl, resolve);
            return;
          }

          const msg = "Unexpected API response";
          updateScene(fresh.id, { status: "failed", error: msg });
          await dbPatch(fresh.id, { status: "failed", error: msg });
          resolve();
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Request failed";
          updateScene(fresh.id, { status: "failed", error: msg });
          await dbPatch(fresh.id, { status: "failed", error: msg });
          resolve();
        }
      });
    },
    [stopPolling, updateScene, pollScene]
  );

  const generateAll = useCallback(async () => {
    setIsGeneratingAll(true);

    // Snapshot only the IDs to preserve order — fresh state is read inside generateScene
    const sceneIds = useStoryboardStore.getState().scenes.map((s) => s.id);

    for (const id of sceneIds) {
      // Re-read from store every iteration — chaining may have updated firstFrameBase64
      const scene = useStoryboardStore.getState().scenes.find((s) => s.id === id);
      if (!scene || !scene.prompt.trim()) continue;
      if (scene.status === "pending" || scene.status === "generating") continue;
      // Awaits full completion + frame chaining before starting the next scene
      await generateScene(scene);
    }

    setIsGeneratingAll(false);
  }, [generateScene, setIsGeneratingAll]);

  return { generateScene, generateAll };
}
