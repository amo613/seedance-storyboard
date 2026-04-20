import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Resolution, Duration } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function imageFileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const RESOLUTION_DIMS: Record<Resolution, { width: number; height: number }> = {
  "480p": { width: 854, height: 480 },
  "720p": { width: 1280, height: 720 },
};

export function estimateCost(resolution: Resolution, duration: Duration): string {
  const { width, height } = RESOLUTION_DIMS[resolution];
  const tokens = (height * width * duration * 24) / 1024;
  const cost = (tokens / 1_000_000) * 7;
  return cost < 0.01 ? "<$0.01" : `~$${cost.toFixed(2)}`;
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Extracts the last frame of a video URL as a base64 data URL.
 * Loads the video in a hidden element, seeks to the last second, draws to canvas.
 */
export async function extractLastFrame(videoUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      // Seek 0.1s before the end to get a clean last frame
      video.currentTime = Math.max(0, video.duration - 0.1);
    };

    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("Canvas context unavailable")); return; }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      video.src = ""; // release
      resolve(dataUrl);
    };

    video.onerror = () => reject(new Error("Failed to load video for frame extraction"));
    video.src = videoUrl;
  });
}

export function extractVideoUrl(content: string): string | null {
  const urlRegex = /https?:\/\/[^\s"'>]+\.mp4[^\s"'>]*/i;
  const match = content.match(urlRegex);
  if (match) return match[0];

  const genericRegex = /https?:\/\/[^\s"'>]+/g;
  const urls = content.match(genericRegex);
  if (urls) {
    for (const url of urls) {
      if (url.includes("video") || url.includes("media") || url.includes("cdn")) {
        return url;
      }
    }
  }
  return null;
}
