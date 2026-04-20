"use client";

import { ModeSelector } from "./ModeSelector";
import { PromptInput } from "./PromptInput";
import { ImageUpload } from "./ImageUpload";
import { AudioToggle } from "./AudioToggle";
import { GenerationSettings } from "./GenerationSettings";
import { GenerateButton } from "./GenerateButton";
import { useGenerationStore } from "@/store/generationStore";

interface GeneratorPanelProps {
  onGenerate: () => void;
}

export function GeneratorPanel({ onGenerate }: GeneratorPanelProps) {
  const mode = useGenerationStore((s) => s.mode);
  const firstFramePreview = useGenerationStore((s) => s.firstFramePreview);
  const lastFramePreview = useGenerationStore((s) => s.lastFramePreview);
  const setFirstFrame = useGenerationStore((s) => s.setFirstFrame);
  const setLastFrame = useGenerationStore((s) => s.setLastFrame);

  return (
    <div className="flex flex-col gap-5 p-6 h-full overflow-y-auto">
      <ModeSelector />

      <PromptInput />

      {mode === "image" && (
        <div className="grid grid-cols-2 gap-3">
          <ImageUpload
            label="First Frame"
            preview={firstFramePreview}
            onUpload={(b64, preview) => setFirstFrame(b64, preview)}
            onRemove={() => setFirstFrame(null, null)}
          />
          <ImageUpload
            label="Last Frame"
            preview={lastFramePreview}
            onUpload={(b64, preview) => setLastFrame(b64, preview)}
            onRemove={() => setLastFrame(null, null)}
          />
        </div>
      )}

      <AudioToggle />

      <GenerationSettings />

      <div className="mt-auto pt-2">
        <GenerateButton onGenerate={onGenerate} />
      </div>
    </div>
  );
}
