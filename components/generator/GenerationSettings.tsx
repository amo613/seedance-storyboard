"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGenerationStore } from "@/store/generationStore";
import type { AspectRatio, Resolution, Duration, SeedDanceModel } from "@/lib/types";
import { estimateCost } from "@/lib/utils";

const ASPECT_RATIOS: { value: AspectRatio; label: string }[] = [
  { value: "16:9", label: "16:9 Landscape" },
  { value: "9:16", label: "9:16 Portrait" },
  { value: "1:1", label: "1:1 Square" },
  { value: "4:3", label: "4:3 Classic" },
];

const RESOLUTIONS: { value: Resolution; label: string }[] = [
  { value: "480p", label: "480p SD" },
  { value: "720p", label: "720p HD" },
];

const DURATIONS: { value: string; label: string }[] = Array.from({ length: 15 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1}s`,
}));

const MODELS: { value: SeedDanceModel; label: string; badge: string }[] = [
  { value: "bytedance/seedance-2.0", label: "Standard", badge: "v2.0" },
  { value: "bytedance/seedance-2.0-fast", label: "Fast", badge: "⚡" },
];

export function GenerationSettings() {
  const settings = useGenerationStore((s) => s.settings);
  const setSettings = useGenerationStore((s) => s.setSettings);

  const cost = estimateCost(settings.resolution, settings.duration);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          Settings
        </label>
        <span className="text-xs text-slate-500">
          Est. cost: <span className="text-violet-400 font-medium">{cost}</span>
        </span>
      </div>

      <div className="flex gap-1.5">
        {MODELS.map((m) => (
          <button
            key={m.value}
            onClick={() => setSettings({ model: m.value })}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${
              settings.model === m.value
                ? "bg-violet-600/30 border-violet-500/50 text-violet-300"
                : "border-white/8 text-slate-400 hover:border-white/20 hover:text-slate-300"
            }`}
          >
            <span>{m.badge}</span>
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Select
          value={settings.aspectRatio}
          onValueChange={(v) => setSettings({ aspectRatio: v as AspectRatio })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ASPECT_RATIOS.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={settings.resolution}
          onValueChange={(v) => setSettings({ resolution: v as Resolution })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESOLUTIONS.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={String(settings.duration)}
          onValueChange={(v) => setSettings({ duration: Number(v) as Duration })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DURATIONS.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
