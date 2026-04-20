import { create } from "zustand";
import type { StoryboardScene, GenerationStatus, VideoSettings } from "@/lib/types";

// ── DB helpers ─────────────────────────────────────────────────────────────────
function sceneToDbRow(scene: StoryboardScene, position: number) {
  return {
    id: scene.id,
    position,
    name: scene.name,
    prompt: scene.prompt,
    settings: JSON.stringify(scene.settings),
    status: scene.status,
    job_id: scene.jobId ?? null,
    polling_url: scene.pollingUrl ?? null,
    video_url: scene.videoUrl ?? null,
    first_frame_b64: scene.firstFrameBase64 ?? null,
    last_frame_b64: scene.lastFrameBase64 ?? null,
    first_frame_pre: scene.firstFramePreview ?? null,
    last_frame_pre: scene.lastFramePreview ?? null,
    error: scene.error ?? null,
    input_refs: scene.inputReferences ? JSON.stringify(scene.inputReferences) : null,
  };
}

async function dbSaveAll(scenes: StoryboardScene[]) {
  try {
    await fetch("/api/scenes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenes: scenes.map((s, i) => sceneToDbRow(s, i)) }),
    });
  } catch (e) {
    console.error("[db] saveAll failed", e);
  }
}

async function dbDeleteScene(id: string) {
  try {
    await fetch(`/api/scenes/${id}`, { method: "DELETE" });
  } catch (e) {
    console.error("[db] delete failed", e);
  }
}

async function dbDeleteAll() {
  try {
    await fetch("/api/scenes", { method: "DELETE" });
  } catch (e) {
    console.error("[db] deleteAll failed", e);
  }
}

const DEFAULT_SETTINGS: VideoSettings = {
  aspectRatio: "9:16",
  resolution: "720p",
  duration: 4,
  audio: false,
  model: "bytedance/seedance-2.0",
};

// Pre-loaded: klout.online script — 8 shots grouped into 4×4s clips
const KLOUT_SCENES: StoryboardScene[] = [
  {
    id: crypto.randomUUID(),
    name: "Scene 1 — The Scroll + The Comment (0:00–0:04)",
    prompt:
      "A young content creator in a warm lived-in bedroom holds their smartphone at chest height, scrolling through a comment feed filled with fire emojis and heart reactions. Camera handheld with subtle documentary-style micro-shake, rack focus pulling from blurry background into sharp focus on the phone screen. Warm yellow ambient indoor lighting, authentic and intimate. The camera decelerates as the phone fills frame and a single comment locks into focus, total stillness. Cinematic 24fps, medium close-up, unproduced documentary aesthetic.",
    settings: { ...DEFAULT_SETTINGS, duration: 4 },
    status: "idle",
  },
  {
    id: crypto.randomUUID(),
    name: "Scene 2 — The Look Up + World Shift (0:04–0:08)",
    prompt:
      "A content creator slowly looks up from their phone in a stylish modern room, expression shifting from confusion to quiet recognition. Camera tilted 7 degrees clockwise with dutch angle. Motion begins at normal speed then decelerates dramatically as the face fills frame — slow motion, time stretching at 15% speed. Warm yellow ambient light gradually shifts to cool blue-white from screen-left, as if a new reality is illuminating them. Horizontal motion blur smear on the deceleration transition. The room feels unstable, dreamlike, the world bending around this single moment. Cinematic, 24fps.",
    settings: { ...DEFAULT_SETTINGS, duration: 4 },
    status: "idle",
  },
  {
    id: crypto.randomUUID(),
    name: "Scene 3 — Data World + Exchange Floor (0:08–0:12)",
    prompt:
      "A content creator stands at the center of a futuristic glass trading floor that materializes around them — deep teal and cyan neon light grid patterns illuminate the floor, walls translucent with glowing data streams. Bloomberg Terminal color palette: deep blacks, electric cyan, metallic surfaces. Silhouettes of people holding glowing phones surround the creator like traders on an exchange floor. Camera executes a slow 20-degree orbital arc from the creator's right shoulder to dead-front, then whips hard left and rapidly dollies back revealing the massive scale of the space. Parallax neon grid reacts to camera movement. Slow push becomes fast pull — kinetic energy building.",
    settings: { ...DEFAULT_SETTINGS, duration: 4 },
    status: "idle",
  },
  {
    id: crypto.randomUUID(),
    name: "Scene 4 — Identity + IPO Card + Brand (0:12–0:16)",
    prompt:
      "A content creator reaches out to touch a glass reflective panel — the surface ripples like disturbed water from their fingertip in slow motion. The creator is split: warm natural light on the left side, cold metallic cyan neon on the right, a vertical axis of identity duality. A shimmering holographic trading card materializes and spins in a full 360-degree rotation, metallic edges catching cyan neon light with liquid-glass crystallization. Confetti and light particles burst outward in slow motion cascade, one freeze at peak burst. Frame blooms to pure white then resolves to pure black with a single glowing cyan geometric logo mark at center, barely breathing with a subtle 2% scale pulse. Photorealistic, luxury brand aesthetic, cinematic.",
    settings: { ...DEFAULT_SETTINGS, duration: 4 },
    status: "idle",
  },
];

interface StoryboardState {
  scenes: StoryboardScene[];
  activeSceneId: string | null;
  isGeneratingAll: boolean;
  isLoaded: boolean; // true once DB load completes

  addScene: () => void;
  removeScene: (id: string) => void;
  updateScene: (id: string, patch: Partial<StoryboardScene>) => void;
  setActiveScene: (id: string | null) => void;
  reorderScene: (id: string, direction: "up" | "down") => void;
  setIsGeneratingAll: (v: boolean) => void;
  loadKloutScript: () => void;
  clearAllScenes: () => void;
  loadFromDB: () => Promise<void>; // called once on app mount
}

const newBlankScene = (): StoryboardScene => ({
  id: crypto.randomUUID(),
  name: `Scene ${Date.now()}`,
  prompt: "",
  settings: { ...DEFAULT_SETTINGS },
  status: "idle",
});

export const useStoryboardStore = create<StoryboardState>((set, get) => ({
  scenes: [], // start empty — loadFromDB fills this
  activeSceneId: null,
  isGeneratingAll: false,
  isLoaded: false,

  loadFromDB: async () => {
    try {
      const res = await fetch("/api/scenes");
      const { scenes: rows } = await res.json();

      if (!Array.isArray(rows) || rows.length === 0) {
        // First run — seed the klout script and save it to DB
        const initial = KLOUT_SCENES.map((s) => ({ ...s, id: crypto.randomUUID() }));
        set({ scenes: initial, activeSceneId: initial[0]?.id ?? null, isLoaded: true });
        await dbSaveAll(initial);
        return;
      }

      // Map DB rows back to StoryboardScene.
      // Reset any in-flight statuses — polling jobs are lost on server restart.
      const scenes: StoryboardScene[] = rows.map((r) => {
        const wasInFlight = r.status === "pending" || r.status === "generating";
        return {
          id: r.id,
          name: r.name,
          prompt: r.prompt,
          settings: { model: "bytedance/seedance-2.0", ...JSON.parse(r.settings) },
          status: wasInFlight ? "idle" : (r.status as GenerationStatus),
          jobId: wasInFlight ? undefined : (r.job_id ?? undefined),
          pollingUrl: wasInFlight ? undefined : (r.polling_url ?? undefined),
          videoUrl: r.video_url ?? undefined,
          firstFrameBase64: r.first_frame_b64 ?? undefined,
          lastFrameBase64: r.last_frame_b64 ?? undefined,
          firstFramePreview: r.first_frame_pre ?? undefined,
          lastFramePreview: r.last_frame_pre ?? undefined,
          inputReferences: r.input_refs ? JSON.parse(r.input_refs) : undefined,
          error: wasInFlight ? undefined : (r.error ?? undefined),
        };
      });

      set({ scenes, activeSceneId: scenes[0]?.id ?? null, isLoaded: true });

      // Persist the reset statuses back to DB so next restart is already clean
      const stuckIds = rows
        .filter((r) => r.status === "pending" || r.status === "generating")
        .map((r) => r.id);
      for (const id of stuckIds) {
        fetch(`/api/scenes/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "idle", job_id: null, polling_url: null, error: null }),
        }).catch(() => {});
      }
    } catch (e) {
      console.error("[db] loadFromDB failed", e);
      set({ isLoaded: true }); // unblock UI even if load fails
    }
  },

  addScene: () => {
    const scene = newBlankScene();
    set((s) => {
      const scenes = [...s.scenes, scene];
      dbSaveAll(scenes);
      return { scenes, activeSceneId: scene.id };
    });
  },

  removeScene: (id) =>
    set((s) => {
      const scenes = s.scenes.filter((sc) => sc.id !== id);
      const activeSceneId =
        s.activeSceneId === id ? (scenes[0]?.id ?? null) : s.activeSceneId;
      dbDeleteScene(id);
      return { scenes, activeSceneId };
    }),

  updateScene: (id, patch) =>
    set((s) => ({
      scenes: s.scenes.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)),
    })),

  setActiveScene: (id) => set({ activeSceneId: id }),

  reorderScene: (id, direction) => {
    const { scenes } = get();
    const idx = scenes.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const newScenes = [...scenes];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= newScenes.length) return;
    [newScenes[idx], newScenes[swapIdx]] = [newScenes[swapIdx], newScenes[idx]];
    set({ scenes: newScenes });
    dbSaveAll(newScenes);
  },

  setIsGeneratingAll: (v) => set({ isGeneratingAll: v }),

  loadKloutScript: () => {
    const scenes = KLOUT_SCENES.map((s) => ({ ...s, id: crypto.randomUUID() }));
    set({ scenes, activeSceneId: scenes[0]?.id ?? null });
    dbSaveAll(scenes);
  },

  clearAllScenes: () => {
    set({ scenes: [], activeSceneId: null, isGeneratingAll: false });
    dbDeleteAll();
  },
}));
