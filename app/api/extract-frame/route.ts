import { NextRequest, NextResponse } from "next/server";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import fs from "fs";
import path from "path";
import os from "os";

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

/**
 * POST /api/extract-frame
 * Body: { videoUrl: string }
 *
 * Downloads the video server-side (no CORS), uses ffmpeg to extract
 * the very last frame, returns it as a base64 JPEG data URL.
 *
 * This is the authoritative frame-chaining step — nothing is left to
 * the browser or canvas tricks.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;

  let videoUrl: string;
  try {
    ({ videoUrl } = await req.json());
    if (!videoUrl || typeof videoUrl !== "string") throw new Error("missing videoUrl");
  } catch {
    return NextResponse.json({ error: "Invalid body — provide { videoUrl }" }, { status: 400 });
  }

  // Unique temp files for this request
  const tmpId = `frame-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const videoPath = path.join(os.tmpdir(), `${tmpId}.mp4`);
  const framePath = path.join(os.tmpdir(), `${tmpId}.jpg`);

  try {
    // ── Step 1: Download the video server-side ────────────────────────────────
    console.log(`[extract-frame] Downloading: ${videoUrl}`);

    const fetchHeaders: Record<string, string> = {};
    // Pass auth if the URL is an OpenRouter signed URL (might not need it,
    // but doesn't hurt for unsigned_urls)
    if (videoUrl.includes("openrouter.ai") && apiKey) {
      fetchHeaders["Authorization"] = `Bearer ${apiKey}`;
    }

    const videoRes = await fetch(videoUrl, { headers: fetchHeaders });
    if (!videoRes.ok) {
      throw new Error(`Video download failed: ${videoRes.status} ${videoRes.statusText}`);
    }

    const videoBuffer = Buffer.from(await videoRes.arrayBuffer());
    if (videoBuffer.byteLength < 1000) {
      throw new Error(`Video too small (${videoBuffer.byteLength} bytes) — likely an error response`);
    }

    fs.writeFileSync(videoPath, videoBuffer);
    console.log(`[extract-frame] Downloaded ${(videoBuffer.byteLength / 1024).toFixed(1)} KB`);

    // ── Step 2: Get video duration via ffprobe ────────────────────────────────
    const duration = await new Promise<number>((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) return reject(new Error(`ffprobe failed: ${err.message}`));
        const dur = metadata.format.duration;
        if (!dur || dur <= 0) return reject(new Error("Could not read video duration"));
        resolve(dur);
      });
    });

    console.log(`[extract-frame] Duration: ${duration.toFixed(3)}s`);

    // Seek to 100ms before the very end to guarantee we're on the last frame
    const seekTo = Math.max(0, duration - 0.1);

    // ── Step 3: Extract last frame with ffmpeg ────────────────────────────────
    await new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .seekInput(seekTo)
        .frames(1)
        .output(framePath)
        .outputOptions([
          "-vframes 1",
          "-q:v 2",       // JPEG quality 2 = very high (scale 1–31)
          "-f image2",
        ])
        .on("end", () => resolve())
        .on("error", (err) => reject(new Error(`ffmpeg error: ${err.message}`)))
        .run();
    });

    // ── Step 4: Read frame and convert to base64 data URL ─────────────────────
    if (!fs.existsSync(framePath)) {
      throw new Error("ffmpeg finished but output frame file not found");
    }

    const frameBuffer = fs.readFileSync(framePath);
    if (frameBuffer.byteLength < 100) {
      throw new Error(`Frame file is suspiciously small: ${frameBuffer.byteLength} bytes`);
    }

    const base64 = `data:image/jpeg;base64,${frameBuffer.toString("base64")}`;
    console.log(
      `[extract-frame] Frame extracted successfully — ` +
      `${(frameBuffer.byteLength / 1024).toFixed(1)} KB, ` +
      `seek=${seekTo.toFixed(3)}s / ${duration.toFixed(3)}s`
    );

    return NextResponse.json({ base64, duration, seekTo });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[extract-frame] FAILED:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    // ── Cleanup temp files ────────────────────────────────────────────────────
    for (const f of [videoPath, framePath]) {
      try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}
