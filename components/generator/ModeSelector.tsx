"use client";

import { Type, Image } from "lucide-react";
import { useGenerationStore } from "@/store/generationStore";
import { cn } from "@/lib/utils";

export function ModeSelector() {
  const mode = useGenerationStore((s) => s.mode);
  const setMode = useGenerationStore((s) => s.setMode);

  return (
    <div className="flex gap-1 p-1 rounded-xl bg-white/4 border border-white/6">
      <button
        onClick={() => setMode("text")}
        className={cn(
          "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200",
          mode === "text"
            ? "bg-violet-600 text-white shadow-lg shadow-violet-900/40"
            : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
        )}
      >
        <Type className="w-4 h-4" />
        Text to Video
      </button>
      <button
        onClick={() => setMode("image")}
        className={cn(
          "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200",
          mode === "image"
            ? "bg-violet-600 text-white shadow-lg shadow-violet-900/40"
            : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
        )}
      >
        <Image className="w-4 h-4" />
        Image to Video
      </button>
    </div>
  );
}
