"use client";

import { useCallback, useState, useRef, useMemo } from "react";
import {
  ChevronUp, ChevronDown, Trash2, Play, Loader2,
  CheckCircle2, AlertCircle, Clock, Download, Link2, Plus, X,
} from "lucide-react";
import { useStoryboardStore } from "@/store/storyboardStore";
import { useSceneGeneration } from "@/hooks/useSceneGeneration";
import { ImageUpload } from "@/components/generator/ImageUpload";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StoryboardScene, InputReference, ReferenceType } from "@/lib/types";
import type { AspectRatio, Resolution, Duration, SeedDanceModel } from "@/lib/types";

const STATUS_ICON = {
  idle: null,
  pending: <Clock className="w-4 h-4 text-amber-400 animate-pulse" />,
  generating: <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />,
  completed: <CheckCircle2 className="w-4 h-4 text-green-400" />,
  failed: <AlertCircle className="w-4 h-4 text-red-400" />,
};

const STATUS_COLOR: Record<string, string> = {
  idle: "border-white/8",
  pending: "border-amber-500/30",
  generating: "border-violet-500/40",
  completed: "border-green-500/30",
  failed: "border-red-500/30",
};

interface SceneCardProps {
  scene: StoryboardScene;
  index: number;
  total: number;
}

// ── Reference Images sub-component ───────────────────────────────────────────
const REF_TYPES: { value: ReferenceType; label: string }[] = [
  { value: "character", label: "Character" },
  { value: "style", label: "Style" },
  { value: "subject", label: "Subject" },
];

function ReferenceImages({
  references,
  onChange,
}: {
  references: InputReference[];
  onChange: (refs: InputReference[]) => void;
}) {
  const handleUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        onChange([...references, { imageUrl: dataUrl, referenceType: "character", preview: dataUrl }]);
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    },
    [references, onChange]
  );

  const updateType = (idx: number, type: ReferenceType) => {
    const next = references.map((r, i) => (i === idx ? { ...r, referenceType: type } : r));
    onChange(next);
  };

  const remove = (idx: number) => {
    onChange(references.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">Reference Images</span>
        <label className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer px-2 py-1 rounded-lg border border-white/8 hover:border-white/20 transition-all">
          <Plus className="w-3 h-3" />
          Add
          <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>
      </div>
      {references.length === 0 && (
        <p className="text-xs text-slate-600 italic">
          Add character/style reference images — use @Image1, @Image2... in your prompt to reference them.
        </p>
      )}
      {references.map((ref, idx) => (
        <div key={idx} className="flex items-center gap-2 bg-white/3 border border-white/8 rounded-lg p-2">
          {ref.preview && (
            <img src={ref.preview} alt="" className="w-10 h-10 object-cover rounded-md shrink-0" />
          )}
          <select
            value={ref.referenceType}
            onChange={(e) => updateType(idx, e.target.value as ReferenceType)}
            className="text-xs bg-white/5 border border-white/8 rounded px-1.5 py-1 text-slate-300 focus:outline-none flex-1"
          >
            {REF_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <span className="text-[10px] text-slate-500 font-mono">@Image{idx + 1}</span>
          <button
            onClick={() => remove(idx)}
            className="p-1 rounded text-slate-600 hover:text-red-400 shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function SceneCard({ scene, index, total }: SceneCardProps) {
  const { updateScene, removeScene, reorderScene, activeSceneId, setActiveScene } =
    useStoryboardStore();
  const { generateScene } = useSceneGeneration();
  const isActive = activeSceneId === scene.id;

  const update = useCallback(
    (patch: Partial<StoryboardScene>) => {
      updateScene(scene.id, patch);
      // Persist to DB — map camelCase keys to snake_case column names
      const dbPatch: Record<string, unknown> = {};
      if ("name" in patch) dbPatch.name = patch.name;
      if ("prompt" in patch) dbPatch.prompt = patch.prompt;
      if ("settings" in patch) dbPatch.settings = JSON.stringify(patch.settings);
      if ("firstFrameBase64" in patch) dbPatch.first_frame_b64 = patch.firstFrameBase64 ?? null;
      if ("lastFrameBase64" in patch) dbPatch.last_frame_b64 = patch.lastFrameBase64 ?? null;
      if ("firstFramePreview" in patch) dbPatch.first_frame_pre = patch.firstFramePreview ?? null;
      if ("lastFramePreview" in patch) dbPatch.last_frame_pre = patch.lastFramePreview ?? null;
      if ("inputReferences" in patch) dbPatch.input_refs = patch.inputReferences ? JSON.stringify(patch.inputReferences) : null;
      if (Object.keys(dbPatch).length > 0) {
        fetch(`/api/scenes/${scene.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dbPatch),
        }).catch((e) => console.error("[db] patch failed", e));
      }
    },
    [updateScene, scene.id]
  );

  const isLoading = scene.status === "pending" || scene.status === "generating";

  // ── @mention autocomplete ──────────────────────────────────────────────────
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const mentionAnchorRef = useRef(0);

  const matchingRefs = useMemo(() => {
    if (mentionQuery === null || !scene.inputReferences?.length) return [];
    return scene.inputReferences
      .map((ref, idx) => ({ ref, tag: `@Image${idx + 1}` }))
      .filter(({ tag }) => tag.toLowerCase().includes(mentionQuery.toLowerCase()));
  }, [mentionQuery, scene.inputReferences]);

  const handlePromptChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      const cursor = e.target.selectionStart ?? 0;
      const before = val.slice(0, cursor);
      const m = before.match(/@(\w*)$/);
      if (m && (scene.inputReferences?.length ?? 0) > 0) {
        mentionAnchorRef.current = cursor - m[0].length;
        setMentionQuery(m[1]);
      } else {
        setMentionQuery(null);
      }
      update({ prompt: val });
    },
    [update, scene.inputReferences]
  );

  const insertMention = useCallback(
    (tag: string) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const cursor = textarea.selectionStart ?? 0;
      const before = scene.prompt.slice(0, mentionAnchorRef.current);
      const after = scene.prompt.slice(cursor);
      const next = before + tag + " " + after;
      update({ prompt: next });
      setMentionQuery(null);
      setTimeout(() => {
        textarea.focus();
        const pos = mentionAnchorRef.current + tag.length + 1;
        textarea.setSelectionRange(pos, pos);
      }, 0);
    },
    [scene.prompt, update]
  );

  return (
    <div
      className={cn(
        "rounded-xl border bg-white/3 transition-all duration-200 overflow-hidden",
        STATUS_COLOR[scene.status] ?? "border-white/8",
        isActive && "ring-1 ring-violet-500/40"
      )}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-4 py-3 cursor-pointer hover:bg-white/3 transition-colors"
        onClick={() => setActiveScene(isActive ? null : scene.id)}
      >
        <span className="w-6 h-6 rounded-full bg-white/8 flex items-center justify-center text-xs font-bold text-slate-400 shrink-0">
          {index + 1}
        </span>
        <p className="text-sm font-medium text-slate-200 flex-1 truncate">{scene.name}</p>
        <div className="flex items-center gap-1">
          {STATUS_ICON[scene.status]}
          {index > 0 && scene.firstFrameBase64 && (
            <span title="First frame auto-chained from previous scene" className="text-[10px] px-1.5 py-0.5 rounded bg-green-900/30 border border-green-500/20 text-green-400 flex items-center gap-0.5">
              <Link2 className="w-2.5 h-2.5" />
              chained
            </span>
          )}
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/6 text-slate-400">
            {scene.settings.duration}s
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/6 text-slate-400">
            {scene.settings.aspectRatio}
          </span>
          {scene.settings.audio && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-900/20 border border-violet-500/20 text-violet-400">🔊</span>
          )}
        </div>
        <div className="flex items-center gap-0.5 ml-1">
          <button
            onClick={(e) => { e.stopPropagation(); reorderScene(scene.id, "up"); }}
            disabled={index === 0}
            className="p-1 rounded text-slate-600 hover:text-slate-300 disabled:opacity-20 disabled:cursor-not-allowed"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); reorderScene(scene.id, "down"); }}
            disabled={index === total - 1}
            className="p-1 rounded text-slate-600 hover:text-slate-300 disabled:opacity-20 disabled:cursor-not-allowed"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); removeScene(scene.id); }}
            className="p-1 rounded text-slate-600 hover:text-red-400 ml-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded editor */}
      {isActive && (
        <div className="border-t border-white/6 p-4 space-y-4">
          {/* Scene name */}
          <input
            type="text"
            value={scene.name}
            onChange={(e) => update({ name: e.target.value })}
            className="w-full bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500/50"
            placeholder="Scene name..."
          />

          {/* Prompt */}
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={scene.prompt}
              onChange={handlePromptChange}
              onKeyDown={(e) => { if (e.key === "Escape") setMentionQuery(null); }}
              rows={5}
              placeholder="Describe this scene… type @ to reference uploaded images"
              className="w-full bg-white/5 border border-white/8 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all"
            />
            {mentionQuery !== null && matchingRefs.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-[#16162a] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                <p className="px-3 pt-2 pb-1 text-[10px] text-slate-500 uppercase tracking-wider font-medium">
                  Reference Images
                </p>
                {matchingRefs.map(({ ref, tag }) => (
                  <button
                    key={tag}
                    onMouseDown={(e) => { e.preventDefault(); insertMention(tag); }}
                    className="flex items-center gap-3 w-full px-3 py-2 hover:bg-white/8 transition-colors text-left"
                  >
                    {ref.preview && (
                      <img src={ref.preview} alt="" className="w-9 h-9 object-cover rounded-lg shrink-0 border border-white/10" />
                    )}
                    <div className="flex flex-col">
                      <span className="text-sm font-mono text-violet-300">{tag}</span>
                      <span className="text-[10px] text-slate-500 capitalize">{ref.referenceType}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Image frames */}
          <div className="grid grid-cols-2 gap-3">
            <ImageUpload
              label="First Frame"
              preview={scene.firstFramePreview ?? null}
              onUpload={(b64, preview) =>
                update({ firstFrameBase64: b64, firstFramePreview: preview })
              }
              onRemove={() =>
                update({ firstFrameBase64: undefined, firstFramePreview: undefined })
              }
            />
            <ImageUpload
              label="Last Frame"
              preview={scene.lastFramePreview ?? null}
              onUpload={(b64, preview) =>
                update({ lastFrameBase64: b64, lastFramePreview: preview })
              }
              onRemove={() =>
                update({ lastFrameBase64: undefined, lastFramePreview: undefined })
              }
            />
          </div>

          {/* Input references */}
          <ReferenceImages
            references={scene.inputReferences ?? []}
            onChange={(refs) => update({ inputReferences: refs })}
          />

          {/* Settings row */}
          <div className="flex flex-wrap gap-2">
            {(["16:9", "9:16", "1:1", "4:3"] as AspectRatio[]).map((ar) => (
              <button
                key={ar}
                onClick={() => update({ settings: { ...scene.settings, aspectRatio: ar } })}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-lg border transition-all",
                  scene.settings.aspectRatio === ar
                    ? "bg-violet-600/30 border-violet-500/50 text-violet-300"
                    : "border-white/8 text-slate-400 hover:border-white/20"
                )}
              >
                {ar}
              </button>
            ))}
            <div className="w-px bg-white/8" />
            {(["480p", "720p"] as Resolution[]).map((res) => (
              <button
                key={res}
                onClick={() => update({ settings: { ...scene.settings, resolution: res } })}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-lg border transition-all",
                  scene.settings.resolution === res
                    ? "bg-violet-600/30 border-violet-500/50 text-violet-300"
                    : "border-white/8 text-slate-400 hover:border-white/20"
                )}
              >
                {res}
              </button>
            ))}
            <div className="w-px bg-white/8" />
            <select
              value={scene.settings.duration}
              onChange={(e) =>
                update({ settings: { ...scene.settings, duration: Number(e.target.value) as Duration } })
              }
              className="text-xs bg-white/5 border border-white/8 rounded-lg px-2 py-1 text-slate-300 focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => i + 4).map((d) => (
                <option key={d} value={d}>{d}s</option>
              ))}
            </select>
            <div className="w-px bg-white/8" />
            <button
              onClick={() => update({ settings: { ...scene.settings, audio: !scene.settings.audio } })}
              className={cn(
                "flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition-all",
                scene.settings.audio
                  ? "bg-violet-600/30 border-violet-500/50 text-violet-300"
                  : "border-white/8 text-slate-400 hover:border-white/20"
              )}
            >
              {scene.settings.audio ? "🔊 Audio" : "🔇 Silent"}
            </button>
            <div className="w-px bg-white/8" />
            {(["bytedance/seedance-2.0", "bytedance/seedance-2.0-fast"] as SeedDanceModel[]).map((m) => (
              <button
                key={m}
                onClick={() => update({ settings: { ...scene.settings, model: m } })}
                className={cn(
                  "text-xs px-2.5 py-1 rounded-lg border transition-all",
                  scene.settings.model === m
                    ? "bg-violet-600/30 border-violet-500/50 text-violet-300"
                    : "border-white/8 text-slate-400 hover:border-white/20"
                )}
              >
                {m === "bytedance/seedance-2.0-fast" ? "⚡ Fast" : "Standard"}
              </button>
            ))}
          </div>

          {/* Error */}
          {scene.status === "failed" && scene.error && (
            <p className="text-xs text-red-400 bg-red-900/10 border border-red-800/20 rounded-lg px-3 py-2">
              {scene.error}
            </p>
          )}

          {/* Video preview */}
          {scene.status === "completed" && scene.videoUrl && (
            <div className="flex flex-col items-center gap-2">
              <div className="rounded-xl overflow-hidden border border-green-500/20 w-fit mx-auto">
                <video
                  key={scene.videoUrl}
                  src={`/api/download?url=${encodeURIComponent(scene.videoUrl)}&inline=1`}
                  autoPlay
                  loop
                  muted
                  controls
                  playsInline
                  style={{ maxHeight: "280px", width: "auto", display: "block" }}
                />
              </div>
              <a
                href={`/api/download?url=${encodeURIComponent(scene.videoUrl)}&filename=scene-${index + 1}.mp4`}
                download={`scene-${index + 1}.mp4`}
                className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
              >
                <Download className="w-3 h-3" />
                Download Scene {index + 1}
              </a>
            </div>
          )}

          {/* Generate button */}
          <div className="flex justify-center">
            <Button
              size="sm"
              onClick={() => generateScene(scene)}
              disabled={isLoading || !scene.prompt.trim()}
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {isLoading
                ? scene.status === "pending"
                  ? "Queued..."
                  : "Generating..."
                : scene.status === "completed"
                ? "Regenerate"
                : "Generate"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
