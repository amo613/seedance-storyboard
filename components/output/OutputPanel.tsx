"use client";

import { Film } from "lucide-react";
import { useGenerationStore } from "@/store/generationStore";
import { GeneratingIndicator } from "./GeneratingIndicator";
import { VideoPlayer } from "./VideoPlayer";
import { ErrorDisplay } from "./ErrorDisplay";

interface OutputPanelProps {
  videoUrl: string | null;
  error: string | null;
  onRegenerate: () => void;
}

export function OutputPanel({ videoUrl, error, onRegenerate }: OutputPanelProps) {
  const status = useGenerationStore((s) => s.status);

  const isLoading = status === "pending" || status === "generating";

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {isLoading && <GeneratingIndicator />}

      {!isLoading && error && (
        <ErrorDisplay message={error} onRetry={onRegenerate} />
      )}

      {!isLoading && videoUrl && !error && (
        <VideoPlayer videoUrl={videoUrl} onRegenerate={onRegenerate} />
      )}

      {!isLoading && !videoUrl && !error && (
        <div className="flex flex-col items-center justify-center gap-4 h-full text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/4 border border-white/8 flex items-center justify-center">
            <Film className="w-7 h-7 text-slate-600" />
          </div>
          <div>
            <p className="text-slate-400 font-medium">Your video will appear here</p>
            <p className="text-slate-600 text-sm mt-1">
              Write a prompt and hit Generate
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4 w-full max-w-xs">
            {[
              "Cinematic sunset over mountains",
              "Anime character walking in rain",
              "Abstract fluid motion in neon colors",
            ].map((example) => (
              <div
                key={example}
                className="rounded-lg border border-white/6 bg-white/3 p-2 text-[11px] text-slate-500 text-center leading-tight"
              >
                {example}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
