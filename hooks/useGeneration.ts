"use client";

import { useCallback, useRef, useState } from "react";
import { useGenerationStore } from "@/store/generationStore";
import type { GenerationRequest, HistoryItem } from "@/lib/types";
import { useHistory } from "./useHistory";

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 120; // 6 minutes max

export function useGeneration() {
  const store = useGenerationStore();
  const { addToHistory } = useHistory();
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollCountRef = useRef(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const poll = useCallback(
    async (generationId: string, req: GenerationRequest, pollingUrl?: string) => {
      if (pollCountRef.current >= MAX_POLLS) {
        stopPolling();
        setError("Generation timed out after 6 minutes.");
        store.setStatus("failed");
        return;
      }

      pollCountRef.current += 1;

      try {
        const urlParam = pollingUrl ? `?url=${encodeURIComponent(pollingUrl)}` : "";
        const res = await fetch(`/api/poll/${generationId}${urlParam}`);
        const data = await res.json();

        if (data.status === "completed" && data.videoUrl) {
          stopPolling();
          setVideoUrl(data.videoUrl);
          store.setStatus("completed");

          const historyItem: HistoryItem = {
            id: generationId,
            prompt: req.prompt,
            mode: req.mode,
            videoUrl: data.videoUrl,
            settings: req.settings,
            timestamp: Date.now(),
            firstFrameBase64: req.firstFrameBase64,
          };
          addToHistory(historyItem);
          return;
        }

        if (data.status === "failed" || data.error) {
          stopPolling();
          setError(data.error ?? "Generation failed");
          store.setStatus("failed");
          return;
        }

        pollTimerRef.current = setTimeout(
          () => poll(generationId, req, pollingUrl),
          POLL_INTERVAL_MS
        );
      } catch (err) {
        stopPolling();
        setError(err instanceof Error ? err.message : "Polling error");
        store.setStatus("failed");
      }
    },
    [stopPolling, store, addToHistory]
  );

  const generate = useCallback(async () => {
    const { prompt, mode, settings, firstFrameBase64, lastFrameBase64 } = store;

    if (!prompt.trim()) return;

    stopPolling();
    pollCountRef.current = 0;
    setVideoUrl(null);
    setError(null);
    store.setStatus("generating");

    const req: GenerationRequest = {
      mode,
      prompt,
      settings,
      firstFrameBase64: firstFrameBase64 ?? undefined,
      lastFrameBase64: lastFrameBase64 ?? undefined,
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "API error");
        store.setStatus("failed");
        return;
      }

      if (data.status === "completed" && data.videoUrl) {
        setVideoUrl(data.videoUrl);
        store.setStatus("completed");
        const historyItem: HistoryItem = {
          id: data.generationId ?? crypto.randomUUID(),
          prompt,
          mode,
          videoUrl: data.videoUrl,
          settings,
          timestamp: Date.now(),
          firstFrameBase64: firstFrameBase64 ?? undefined,
        };
        addToHistory(historyItem);
        return;
      }

      if (data.generationId) {
        store.setStatus("pending");
        poll(data.generationId, req, data.pollingUrl);
        return;
      }

      setError("Unexpected API response");
      store.setStatus("failed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      store.setStatus("failed");
    }
  }, [store, stopPolling, poll, addToHistory]);

  const reset = useCallback(() => {
    stopPolling();
    setVideoUrl(null);
    setError(null);
    store.reset();
  }, [stopPolling, store]);

  return {
    generate,
    reset,
    videoUrl,
    error,
    status: store.status,
  };
}
