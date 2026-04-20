import type { GenerationRequest } from "./types";

const OPENROUTER_BASE = "https://openrouter.ai/api/v1";

export function buildVideoRequestBody(req: GenerationRequest) {
  const { prompt, settings, firstFrameBase64, lastFrameBase64, inputReferences } = req;

  const body: Record<string, unknown> = {
    model: settings.model,
    prompt,
    aspect_ratio: settings.aspectRatio,
    duration: settings.duration,
    resolution: settings.resolution,
    generate_audio: settings.audio,
  };

  // frame_images: first/last frame for image-to-video
  // OpenRouter requires: { type: "image_url", image_url: { url: "..." }, frame_type: "..." }
  const frameImages: unknown[] = [];
  if (firstFrameBase64) {
    frameImages.push({ type: "image_url", image_url: { url: firstFrameBase64 }, frame_type: "first_frame" });
  }
  if (lastFrameBase64) {
    frameImages.push({ type: "image_url", image_url: { url: lastFrameBase64 }, frame_type: "last_frame" });
  }
  if (frameImages.length > 0) {
    body.frame_images = frameImages;
  }

  // input_references: character / style / subject reference images
  // OpenRouter requires: { type: "image_url", image_url: { url: "..." }, reference_type: "..." }
  if (inputReferences && inputReferences.length > 0) {
    body.input_references = inputReferences.map((ref) => ({
      type: "image_url",
      image_url: { url: ref.imageUrl },
      reference_type: ref.referenceType,
    }));
  }

  return body;
}

export async function submitVideoGeneration(
  req: GenerationRequest,
  apiKey: string
): Promise<{ jobId: string; pollingUrl: string }> {
  const body = buildVideoRequestBody(req);

  const response = await fetch(`${OPENROUTER_BASE}/videos`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://seedance-studio.local",
      "X-Title": "SeedDance Studio",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenRouter error ${response.status}: ${errText}`);
  }

  const data = await response.json();

  if (!data.id) {
    throw new Error(`No job ID in response: ${JSON.stringify(data)}`);
  }

  const pollingUrl: string = data.polling_url ?? `${OPENROUTER_BASE}/videos/${data.id}`;

  return { jobId: data.id, pollingUrl };
}

export async function pollVideoGeneration(
  jobId: string,
  apiKey: string
): Promise<{ status: string; videoUrl?: string; error?: string }> {
  const response = await fetch(`${OPENROUTER_BASE}/videos/${jobId}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Poll error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const status: string = data.status ?? "pending";

  let videoUrl: string | undefined;
  if (status === "completed") {
    const urls: string[] = data.unsigned_urls ?? data.video_urls ?? [];
    videoUrl = urls[0] ?? data.url ?? data.video_url;
  }

  const error: string | undefined =
    status === "failed" ? data.error ?? "Generation failed" : undefined;

  return { status, videoUrl, error };
}
