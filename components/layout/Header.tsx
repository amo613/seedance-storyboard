"use client";

import { Clapperboard, History, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type AppMode = "generator" | "storyboard";

interface HeaderProps {
  appMode: AppMode;
  onAppModeChange: (mode: AppMode) => void;
  onHistoryToggle: () => void;
  historyOpen: boolean;
}

export function Header({ appMode, onAppModeChange, onHistoryToggle, historyOpen }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-white/6 bg-[#0d0d16]/80 backdrop-blur-md sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30">
          <Clapperboard className="w-4 h-4 text-violet-400" />
        </div>
        <div>
          <span className="text-white font-semibold text-lg tracking-tight">
            SeedDance Studio
          </span>
          <span className="ml-2 text-[10px] font-medium px-1.5 py-0.5 rounded bg-violet-600/20 text-violet-400 border border-violet-500/20">
            2.0
          </span>
        </div>
      </div>

      {/* Mode toggle */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-white/4 border border-white/6">
        <button
          onClick={() => onAppModeChange("generator")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
            appMode === "generator"
              ? "bg-violet-600 text-white shadow-md"
              : "text-slate-400 hover:text-slate-200"
          )}
        >
          <Clapperboard className="w-3.5 h-3.5" />
          Generator
        </button>
        <button
          onClick={() => onAppModeChange("storyboard")}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
            appMode === "storyboard"
              ? "bg-violet-600 text-white shadow-md"
              : "text-slate-400 hover:text-slate-200"
          )}
        >
          <LayoutList className="w-3.5 h-3.5" />
          Storyboard
        </button>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={onHistoryToggle}
        className={historyOpen ? "bg-violet-600/20 border-violet-500/30 text-violet-300" : ""}
      >
        <History className="w-4 h-4" />
        History
      </Button>
    </header>
  );
}
