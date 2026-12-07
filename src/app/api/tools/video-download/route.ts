import { NextRequest, NextResponse } from "next/server";
import {
  assertPublicHttpUrl,
  guessFileName,
  VideoUrlError,
} from "@/lib/video-url";

const UA =
  "Mozilla/5.0 (compatible; ToolHubVideoBot/1.0; +https://example.com/about)";
const MAX_BYTES = 500 * 1024 * 1024; // 500 MB hard cap

/**
 * Streams a remote video to the browser as an attachment download.
 * Range requests are passed through so the preview can seek.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url") || "";
  let url: URL;
  try {
    url = assertPublicHttpUrl(raw);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid URL" },
      { status: 400 }
    );
  }

  try {
    const range = req.headers.get("range") || undefined;
    const upstream = await fetch(url.href, {
      headers: { "user-agent": UA, ...(range ? { range } : {}) },
      redirect: "follow",
      signal: AbortSignal.timeout(30_000),
    });
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream error (HTTP ${upstream.status})` },
        { status: 502 }
      );
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (!range && contentLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "File too large (max 500 MB)" },
        { status: 413 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "video/mp4";
    const fileName = guessFileName(url, contentType);
    const safeName = fileName.replace(/[^\w.\- ]/g, "_");

    const headers = new Headers();
    headers.set("content-type", contentType);
    headers.set(
      "content-disposition",
      `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`
    );
    headers.set("accept-ranges", "bytes");
    headers.set("cache-control", "no-store");
    const cl = upstream.headers.get("content-length");
    if (cl) headers.set("content-length", cl);
    const cr = upstream.headers.get("content-range");
    if (cr) headers.set("content-range", cr);

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return NextResponse.json(
      { error: timedOut ? "Download timed out" : "Could not fetch the video" },
      { status: 502 }
    );
  }
}
