"use client";

import { X, Trash2 } from "lucide-react";
import type { HistoryItem } from "@/lib/types";
import { HistoryCard } from "./HistoryCard";
import { Button } from "@/components/ui/button";

interface HistoryPanelProps {
  items: HistoryItem[];
  onClose: () => void;
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

export function HistoryPanel({
  items,
  onClose,
  onSelect,
  onDelete,
  onClear,
}: HistoryPanelProps) {
  return (
    <aside className="fixed top-0 right-0 h-full w-80 bg-[#0d0d16] border-l border-white/8 z-50 flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/6">
        <div>
          <h2 className="text-sm font-semibold text-white">History</h2>
          <p className="text-xs text-slate-500">{items.length} generations</p>
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClear}
              className="text-slate-600 hover:text-red-400"
              title="Clear all"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 h-40 text-center">
            <p className="text-slate-500 text-sm">No videos yet</p>
            <p className="text-slate-600 text-xs">Generate your first video to see it here</p>
          </div>
        ) : (
          items.map((item) => (
            <HistoryCard
              key={item.id}
              item={item}
              onSelect={(i) => {
                onSelect(i);
                onClose();
              }}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </aside>
  );
}
