import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === "your_key_here") {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY not configured" },
      { status: 500 }
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing generation ID" }, { status: 400 });
  }

  // Use the exact polling_url from OpenRouter if passed, otherwise construct it
  const searchParams = req.nextUrl.searchParams;
  const customUrl = searchParams.get("url");
  const pollUrl = customUrl
    ? decodeURIComponent(customUrl)
    : `https://openrouter.ai/api/v1/videos/${id}`;

  try {
    const response = await fetch(pollUrl, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    const rawText = await response.text();
    console.log(`[poll] ${id} → ${response.status}: ${rawText.slice(0, 300)}`);

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: `Non-JSON response (${response.status}): ${rawText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    if (!response.ok) {
      // OpenRouter returned an error — pass it through with the status
      return NextResponse.json(
        { error: `OpenRouter ${response.status}: ${JSON.stringify(data)}`, status: "failed" },
        { status: response.status }
      );
    }

    const status = (data.status as string) ?? "pending";
    let videoUrl: string | undefined;

    if (status === "completed") {
      const urls = (data.unsigned_urls as string[]) ?? [];
      videoUrl = urls[0] ?? (data.url as string) ?? (data.video_url as string);
    }

    const error =
      status === "failed"
        ? (data.error as string) ?? "Generation failed"
        : undefined;

    return NextResponse.json({ status, videoUrl, error, raw: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[poll] fetch error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
