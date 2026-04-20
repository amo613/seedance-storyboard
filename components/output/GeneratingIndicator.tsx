"use client";

import { useGenerationStore } from "@/store/generationStore";

const MESSAGES: Record<string, string[]> = {
  pending: ["Queued", "Waiting for processing slot..."],
  generating: ["Generating", "SeedDance 2.0 is crafting your video..."],
};

export function GeneratingIndicator() {
  const status = useGenerationStore((s) => s.status);
  const [title, subtitle] = MESSAGES[status] ?? ["Processing", "Please wait..."];

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="relative">
        <div className="w-20 h-20 rounded-full border-2 border-violet-500/20 animate-pulse" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-t-violet-500 border-violet-500/10 animate-spin" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-5 h-5 rounded-full bg-violet-500/60 animate-pulse" />
        </div>
      </div>

      <div>
        <p className="text-white font-semibold text-lg">{title}</p>
        <p className="text-slate-400 text-sm mt-1">{subtitle}</p>
        <p className="text-slate-600 text-xs mt-2">This may take 30 seconds to a few minutes</p>
      </div>

      <div className="flex gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-violet-500/40 animate-pulse"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}
