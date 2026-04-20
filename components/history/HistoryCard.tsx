"use client";

import { Trash2 } from "lucide-react";
import type { HistoryItem } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";

interface HistoryCardProps {
  item: HistoryItem;
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
}

export function HistoryCard({ item, onSelect, onDelete }: HistoryCardProps) {
  return (
    <div
      className="group relative rounded-xl border border-white/6 bg-white/3 hover:bg-white/5 hover:border-white/10 transition-all cursor-pointer overflow-hidden"
      onClick={() => onSelect(item)}
    >
      <div className="aspect-video bg-black relative overflow-hidden">
        <video
          src={`/api/download?url=${encodeURIComponent(item.videoUrl)}&inline=1`}
          className="w-full h-full object-cover"
          muted
          playsInline
          onMouseEnter={(e) => (e.currentTarget as HTMLVideoElement).play()}
          onMouseLeave={(e) => {
            const v = e.currentTarget as HTMLVideoElement;
            v.pause();
            v.currentTime = 0;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-2 left-2 flex gap-1">
          {[item.settings.aspectRatio, item.settings.duration + "s"].map((t) => (
            <span
              key={t}
              className="text-[9px] px-1.5 py-0.5 rounded bg-black/60 text-slate-300 border border-white/10"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="p-3">
        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{item.prompt}</p>
        <p className="text-[10px] text-slate-600 mt-1.5">{formatTimestamp(item.timestamp)}</p>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(item.id);
        }}
        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </div>
  );
}
