"use client";

import { useState } from "react";
import { Download, Copy, RefreshCw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGenerationStore } from "@/store/generationStore";

interface VideoPlayerProps {
  videoUrl: string;
  onRegenerate: () => void;
}

export function VideoPlayer({ videoUrl, onRegenerate }: VideoPlayerProps) {
  const [copied, setCopied] = useState(false);
  const { prompt, mode, settings } = useGenerationStore();

  const proxyUrl = `/api/download?url=${encodeURIComponent(videoUrl)}&inline=1`;
  const downloadUrl = `/api/download?url=${encodeURIComponent(videoUrl)}&filename=seedance-${Date.now()}.mp4`;

  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `seedance-${Date.now()}.mp4`;
    a.click();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(videoUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="rounded-xl overflow-hidden bg-black border border-white/8 shadow-2xl">
        <video
          key={videoUrl}
          src={proxyUrl}
          autoPlay
          loop
          controls
          playsInline
          className="w-full"
        />
      </div>

      <div className="rounded-xl border border-white/6 bg-white/3 px-4 py-3 space-y-1">
        <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Details</p>
        <p className="text-sm text-slate-300 line-clamp-2">{prompt}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            mode === "text" ? "Text to Video" : "Image to Video",
            settings.aspectRatio,
            settings.resolution,
            `${settings.duration}s`,
            settings.audio ? "Audio" : "Silent",
          ].map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-slate-400 bg-white/3"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="default" className="flex-1" onClick={handleDownload}>
          <Download className="w-4 h-4" />
          Download
        </Button>
        <Button variant="outline" onClick={handleCopy}>
          {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy URL"}
        </Button>
        <Button variant="ghost" onClick={onRegenerate}>
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
