import { NextRequest, NextResponse } from "next/server";

// Proxies OpenRouter video URLs through the server.
// Used for both download (Content-Disposition: attachment) and
// inline playback (video src) — supports Range requests for seeking.
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  const filename = req.nextUrl.searchParams.get("filename") ?? "scene.mp4";
  const inline = req.nextUrl.searchParams.get("inline") === "1";

  if (!url) {
    return NextResponse.json({ error: "Missing url param" }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 });
  }

  // Forward Range header so the browser can seek within the video
  const rangeHeader = req.headers.get("range");
  const upstreamHeaders: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
  };
  if (rangeHeader) upstreamHeaders["Range"] = rangeHeader;

  const upstream = await fetch(url, { headers: upstreamHeaders });

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json(
      { error: `Upstream ${upstream.status}` },
      { status: upstream.status }
    );
  }

  const contentType = upstream.headers.get("content-type") ?? "video/mp4";
  const responseHeaders: Record<string, string> = {
    "Content-Type": contentType,
    "Content-Disposition": inline
      ? `inline; filename="${filename}"`
      : `attachment; filename="${filename}"`,
    "Accept-Ranges": "bytes",
  };

  // Forward range-related headers for seeking support
  for (const h of ["Content-Length", "Content-Range"]) {
    const v = upstream.headers.get(h);
    if (v) responseHeaders[h] = v;
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
