"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useGenerationStore } from "@/store/generationStore";

export function AudioToggle() {
  const audio = useGenerationStore((s) => s.settings.audio);
  const setSettings = useGenerationStore((s) => s.setSettings);

  return (
    <div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/4 px-4 py-3">
      <div className="flex items-center gap-3">
        {audio ? (
          <Volume2 className="w-4 h-4 text-violet-400" />
        ) : (
          <VolumeX className="w-4 h-4 text-slate-500" />
        )}
        <div>
          <p className="text-sm font-medium text-slate-200">Audio Generation</p>
          <p className="text-xs text-slate-500">
            {audio ? "AI generates matching audio track" : "Silent video"}
          </p>
        </div>
      </div>
      <Switch
        checked={audio}
        onCheckedChange={(checked) => setSettings({ audio: checked })}
      />
    </div>
  );
}
