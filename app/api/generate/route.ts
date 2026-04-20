import { NextRequest, NextResponse } from "next/server";
import { submitVideoGeneration } from "@/lib/openrouter";
import type { GenerationRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === "your_key_here") {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY not configured" },
      { status: 500 }
    );
  }

  let body: GenerationRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!body.prompt?.trim()) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  try {
    const { jobId, pollingUrl } = await submitVideoGeneration(body, apiKey);
    console.log("[generate] Job submitted:", jobId, pollingUrl);
    return NextResponse.json({ status: "pending", generationId: jobId, pollingUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[generate] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
