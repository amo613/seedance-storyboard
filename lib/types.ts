export type GenerationMode = "text" | "image";

export type AspectRatio = "16:9" | "9:16" | "1:1" | "4:3";
export type Resolution = "480p" | "720p";
export type Duration = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
export type SeedDanceModel = "bytedance/seedance-2.0" | "bytedance/seedance-2.0-fast";
export type GenerationStatus = "idle" | "pending" | "generating" | "completed" | "failed";

export interface VideoSettings {
  aspectRatio: AspectRatio;
  resolution: Resolution;
  duration: Duration;
  audio: boolean;
  model: SeedDanceModel;
}

export type ReferenceType = "character" | "style" | "subject";

export interface InputReference {
  imageUrl: string;       // base64 data URL or public HTTPS URL
  referenceType: ReferenceType;
  preview?: string;       // thumbnail shown in UI (same as imageUrl for base64)
}

export interface GenerationRequest {
  mode: GenerationMode;
  prompt: string;
  settings: VideoSettings;
  firstFrameBase64?: string;
  lastFrameBase64?: string;
  inputReferences?: InputReference[];
}

export interface GenerationJob {
  id: string;
  status: GenerationStatus;
  videoUrl?: string;
  error?: string;
  request: GenerationRequest;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  prompt: string;
  mode: GenerationMode;
  videoUrl: string;
  settings: VideoSettings;
  timestamp: number;
  firstFrameBase64?: string;
}

export interface OpenRouterResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  model: string;
}

export interface PollResponse {
  status: GenerationStatus;
  videoUrl?: string;
  error?: string;
}

// Storyboard
export interface StoryboardScene {
  id: string;
  name: string;
  prompt: string;
  settings: VideoSettings;
  firstFrameBase64?: string;
  lastFrameBase64?: string;
  firstFramePreview?: string;
  lastFramePreview?: string;
  inputReferences?: InputReference[];
  status: GenerationStatus;
  jobId?: string;
  pollingUrl?: string;
  videoUrl?: string;
  error?: string;
}
