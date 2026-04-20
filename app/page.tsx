"use client";

import { useState, useEffect, useCallback } from "react";
import { Header, type AppMode } from "@/components/layout/Header";
import { GeneratorPanel } from "@/components/generator/GeneratorPanel";
import { OutputPanel } from "@/components/output/OutputPanel";
import { StoryboardPanel } from "@/components/storyboard/StoryboardPanel";
import { HistoryPanel } from "@/components/history/HistoryPanel";
import {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
} from "@/components/ui/toast";
import { useGeneration } from "@/hooks/useGeneration";
import { useHistory } from "@/hooks/useHistory";
import { useGenerationStore } from "@/store/generationStore";
import { useStoryboardStore } from "@/store/storyboardStore";
import type { HistoryItem } from "@/lib/types";

export default function Home() {
  const [appMode, setAppMode] = useState<AppMode>("generator");
  const [historyOpen, setHistoryOpen] = useState(false);
  const { generate, reset, videoUrl, error, status } = useGeneration();
  const { history, clearHistory, removeItem } = useHistory();
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const { toasts, toast, dismiss } = useToasts();

  const setPrompt = useGenerationStore((s) => s.setPrompt);
  const setMode = useGenerationStore((s) => s.setMode);
  const loadFromDB = useStoryboardStore((s) => s.loadFromDB);
  const isLoaded = useStoryboardStore((s) => s.isLoaded);

  useEffect(() => {
    loadFromDB();
  }, [loadFromDB]);

  const activeVideo = videoUrl ?? selectedVideo;

  const handleGenerate = useCallback(async () => {
    setSelectedVideo(null);
    await generate();
  }, [generate]);

  const handleHistorySelect = useCallback(
    (item: HistoryItem) => {
      setSelectedVideo(item.videoUrl);
      setPrompt(item.prompt);
      setMode(item.mode);
    },
    [setPrompt, setMode]
  );

  const handleRegenerate = useCallback(() => {
    setSelectedVideo(null);
    reset();
  }, [reset]);

  useEffect(() => {
    if (status === "completed" && videoUrl) {
      toast({ title: "Video ready!", description: "Your video has been generated." });
    }
    if (status === "failed" && error) {
      toast({ title: "Generation failed", description: error, variant: "destructive" });
    }
  }, [status, videoUrl, error]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && appMode === "generator") {
        handleGenerate();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleGenerate, appMode]);

  return (
    <ToastProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-[#0a0a0f]">
        <Header
          appMode={appMode}
          onAppModeChange={setAppMode}
          onHistoryToggle={() => setHistoryOpen((o) => !o)}
          historyOpen={historyOpen}
        />

        {!isLoaded && (
          <div className="fixed inset-0 bg-[#0a0a0f] z-50 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-8 h-8 border-2 border-t-violet-500 border-violet-500/10 rounded-full animate-spin mx-auto" />
              <p className="text-slate-500 text-sm">Loading scenes...</p>
            </div>
          </div>
        )}

        <main className="flex flex-1 overflow-hidden">
          {appMode === "generator" ? (
            <>
              <div className="w-[400px] min-w-[360px] border-r border-white/6 flex flex-col overflow-hidden">
                <GeneratorPanel onGenerate={handleGenerate} />
              </div>
              <div className="flex-1 overflow-hidden flex flex-col">
                <OutputPanel
                  videoUrl={activeVideo}
                  error={error}
                  onRegenerate={handleRegenerate}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-hidden">
              <StoryboardPanel />
            </div>
          )}
        </main>

        {historyOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
              onClick={() => setHistoryOpen(false)}
            />
            <HistoryPanel
              items={history}
              onClose={() => setHistoryOpen(false)}
              onSelect={(i) => {
                handleHistorySelect(i);
                setHistoryOpen(false);
                setAppMode("generator");
              }}
              onDelete={removeItem}
              onClear={clearHistory}
            />
          </>
        )}
      </div>

      <ToastViewport />
      {toasts.map((t) => (
        <Toast key={t.id} variant={t.variant} open>
          <div className="flex-1">
            <ToastTitle>{t.title}</ToastTitle>
            {t.description && <ToastDescription>{t.description}</ToastDescription>}
          </div>
          <ToastClose onClick={() => dismiss(t.id)} />
        </Toast>
      ))}
    </ToastProvider>
  );
}

function useToasts() {
  const [toasts, setToasts] = useState<
    Array<{
      id: string;
      title: string;
      description?: string;
      variant?: "default" | "destructive";
    }>
  >([]);

  const toast = useCallback(
    ({
      title,
      description,
      variant = "default",
    }: {
      title: string;
      description?: string;
      variant?: "default" | "destructive";
    }) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    },
    []
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, toast, dismiss };
}
