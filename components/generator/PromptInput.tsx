"use client";

import { useGenerationStore } from "@/store/generationStore";

const MAX_CHARS = 2000;

const PLACEHOLDERS = {
  text: "A cinematic wide shot of a glowing neon city at night, slow dolly forward, rain reflecting lights on the street...",
  image: "Describe the motion: slow camera pan right, gentle zoom in, character walks toward camera...",
};

export function PromptInput() {
  const mode = useGenerationStore((s) => s.mode);
  const prompt = useGenerationStore((s) => s.prompt);
  const setPrompt = useGenerationStore((s) => s.setPrompt);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          Prompt
        </label>
        <span
          className={`text-xs ${
            prompt.length > MAX_CHARS * 0.9 ? "text-amber-400" : "text-slate-500"
          }`}
        >
          {prompt.length}/{MAX_CHARS}
        </span>
      </div>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value.slice(0, MAX_CHARS))}
        placeholder={PLACEHOLDERS[mode]}
        rows={4}
        className="w-full rounded-xl border border-white/8 bg-white/4 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/40 transition-all"
      />
    </div>
  );
}
