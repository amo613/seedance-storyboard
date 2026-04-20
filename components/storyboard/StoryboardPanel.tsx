"use client";

import { Plus, Zap, Film, RotateCcw } from "lucide-react";
import { useStoryboardStore } from "@/store/storyboardStore";
import { useSceneGeneration } from "@/hooks/useSceneGeneration";
import { SceneCard } from "./SceneCard";
import { Button } from "@/components/ui/button";

export function StoryboardPanel() {
  const { scenes, addScene, isGeneratingAll, clearAllScenes } = useStoryboardStore();
  const { generateAll } = useSceneGeneration();

  const completedCount = scenes.filter((s) => s.status === "completed").length;
  const totalDuration = scenes.reduce((acc, s) => acc + s.settings.duration, 0);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/6 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-white">Storyboard</h2>
          <p className="text-xs text-slate-500">
            {completedCount}/{scenes.length} scenes done · {totalDuration}s total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllScenes}
            className="text-slate-500 hover:text-red-400 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={addScene}
          >
            <Plus className="w-4 h-4" />
            Add Scene
          </Button>
          <Button
            size="sm"
            onClick={generateAll}
            disabled={isGeneratingAll || scenes.length === 0}
          >
            <Zap className="w-4 h-4" />
            {isGeneratingAll ? "Generating..." : "Generate All"}
          </Button>
        </div>
      </div>

      {/* Scene list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {scenes.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 h-40 text-center">
            <Film className="w-8 h-8 text-slate-600" />
            <div>
              <p className="text-slate-400 text-sm">No scenes yet</p>
              <p className="text-slate-600 text-xs mt-1">Add scenes or load the klout.online script</p>
            </div>
            <Button variant="outline" size="sm" onClick={addScene}>
              <Plus className="w-4 h-4" />
              Add First Scene
            </Button>
          </div>
        ) : (
          scenes.map((scene, i) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              index={i}
              total={scenes.length}
            />
          ))
        )}
      </div>

      {/* Footer: all videos done → show combined info */}
      {completedCount === scenes.length && scenes.length > 0 && (
        <div className="shrink-0 border-t border-green-500/20 bg-green-900/10 px-4 py-3">
          <p className="text-xs text-green-400 font-medium">
            All {scenes.length} scenes generated — download each above and stitch in your editor.
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Total runtime: ~{totalDuration}s · Use First/Last Frame for seamless transitions between scenes.
          </p>
        </div>
      )}
    </div>
  );
}
