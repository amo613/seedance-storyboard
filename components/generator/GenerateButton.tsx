"use client";

import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGenerationStore } from "@/store/generationStore";

interface GenerateButtonProps {
  onGenerate: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  idle: "Generate Video",
  pending: "Queued...",
  generating: "Generating...",
  completed: "Generate Again",
  failed: "Try Again",
};

export function GenerateButton({ onGenerate }: GenerateButtonProps) {
  const status = useGenerationStore((s) => s.status);
  const prompt = useGenerationStore((s) => s.prompt);

  const isLoading = status === "pending" || status === "generating";
  const isDisabled = isLoading || !prompt.trim();

  return (
    <Button
      size="lg"
      className="w-full h-12 text-base font-semibold tracking-wide"
      onClick={onGenerate}
      disabled={isDisabled}
    >
      {isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <Sparkles className="w-5 h-5" />
      )}
      {STATUS_LABELS[status] ?? "Generate Video"}
    </Button>
  );
}
