import { create } from "zustand";
import type {
  GenerationJob,
  GenerationMode,
  VideoSettings,
  GenerationStatus,
} from "@/lib/types";

interface GenerationState {
  mode: GenerationMode;
  prompt: string;
  settings: VideoSettings;
  firstFrameBase64: string | null;
  lastFrameBase64: string | null;
  firstFramePreview: string | null;
  lastFramePreview: string | null;
  currentJob: GenerationJob | null;
  status: GenerationStatus;

  setMode: (mode: GenerationMode) => void;
  setPrompt: (prompt: string) => void;
  setSettings: (settings: Partial<VideoSettings>) => void;
  setFirstFrame: (base64: string | null, preview: string | null) => void;
  setLastFrame: (base64: string | null, preview: string | null) => void;
  setCurrentJob: (job: GenerationJob | null) => void;
  setStatus: (status: GenerationStatus) => void;
  reset: () => void;
}

const defaultSettings: VideoSettings = {
  aspectRatio: "16:9",
  resolution: "720p",
  duration: 5,
  audio: false,
  model: "bytedance/seedance-2.0",
};

export const useGenerationStore = create<GenerationState>((set) => ({
  mode: "text",
  prompt: "",
  settings: defaultSettings,
  firstFrameBase64: null,
  lastFrameBase64: null,
  firstFramePreview: null,
  lastFramePreview: null,
  currentJob: null,
  status: "idle",

  setMode: (mode) => set({ mode }),
  setPrompt: (prompt) => set({ prompt }),
  setSettings: (partial) =>
    set((state) => ({ settings: { ...state.settings, ...partial } })),
  setFirstFrame: (base64, preview) =>
    set({ firstFrameBase64: base64, firstFramePreview: preview }),
  setLastFrame: (base64, preview) =>
    set({ lastFrameBase64: base64, lastFramePreview: preview }),
  setCurrentJob: (job) => set({ currentJob: job }),
  setStatus: (status) => set({ status }),
  reset: () =>
    set({
      currentJob: null,
      status: "idle",
    }),
}));
