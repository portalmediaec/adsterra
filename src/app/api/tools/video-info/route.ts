import { NextRequest, NextResponse } from "next/server";
import {
  assertPublicHttpUrl,
  guessFileName,
  VideoUrlError,
} from "@/lib/video-url";

const UA =
  "Mozilla/5.0 (compatible; ToolHubVideoBot/1.0; +https://example.com/about)";
const MAX_HTML_BYTES = 2_000_000;
const VIDEO_EXT_RE = /\.(mp4|webm|ogv|ogg|mov|m4v|mkv)(?=$|[?#])/i;

interface DirectInfo {
  videoUrl: string;
  fileName: string;
  contentType: string;
  size: number | null;
}

function fetchWithTimeout(url: string, ms: number, headers: Record<string, string>) {
  return fetch(url, {
    headers,
    redirect: "follow",
    signal: AbortSignal.timeout(ms),
  });
}

/** Probe a URL; if it is (or serves) a video file, return its info. */
async function probeDirect(url: string): Promise<DirectInfo | null> {
  const res = await fetchWithTimeout(url, 10_000, {
    "user-agent": UA,
    accept: "video/*,*/*",
    range: "bytes=0-1",
  });
  if (!res.ok && res.status !== 206) return null;
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  const u = new URL(url);
  const isHtml = ct.includes("html") || ct.includes("xml");
  const extVideo = VIDEO_EXT_RE.test(u.pathname) && !isHtml;
  if (!ct.startsWith("video/") && !extVideo) return null;

  let size: number | null = null;
  if (res.status === 206) {
    const total = res.headers.get("content-range")?.split("/")[1];
    if (total && /^\d+$/.test(total)) size = Number(total);
  } else {
    const cl = res.headers.get("content-length");
    if (cl && /^\d+$/.test(cl)) size = Number(cl);
  }
  return {
    videoUrl: url,
    fileName: guessFileName(u, ct),
    contentType: ct || "video/mp4",
    size,
  };
}

/** Extract candidate video URLs from og:video metas / <video> / <source> tags. */
function extractVideoCandidates(html: string): string[] {
  const out: string[] = [];
  const push = (s?: string) => {
    if (!s) return;
    const t = s.trim();
    if (!t) return;
    if (t.startsWith("#") || t.startsWith("data:") || t.startsWith("blob:")) return;
    out.push(t);
  };

  const metaNames = "og:video|og:video:url|og:video:secure_url|twitter:player:stream";
  // property/name before content
  for (const m of html.matchAll(
    new RegExp(`<meta[^>]+(?:property|name)=["'](?:${metaNames})["'][^>]*>`, "gi")
  )) {
    push(/content=["']([^"']+)["']/i.exec(m[0])?.[1]);
  }
  // content before property/name
  for (const m of html.matchAll(
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:${metaNames})["']`,
      "gi"
    )
  )) {
    push(m[1]);
  }
  for (const m of html.matchAll(/<video[^>]+src=["']([^"']+)["']/gi)) push(m[1]);
  for (const m of html.matchAll(/<source[^>]+src=["']([^"']+)["']/gi)) push(m[1]);
  return out;
}

export async function POST(req: NextRequest) {
  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const raw = (body.url || "").trim();
  if (!raw) {
    return NextResponse.json({ error: "A video URL is required" }, { status: 400 });
  }

  let pageUrl: URL;
  try {
    pageUrl = assertPublicHttpUrl(raw);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid URL" },
      { status: 400 }
    );
  }

  try {
    // 1) Direct video file?
    const direct = await probeDirect(pageUrl.href);
    if (direct) {
      return NextResponse.json({ ...direct, source: "direct" });
    }

    // 2) HTML page exposing video metadata?
    const res = await fetchWithTimeout(pageUrl.href, 10_000, {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml,*/*",
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `Could not load that page (HTTP ${res.status})` },
        { status: 422 }
      );
    }
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("html") && !ct.includes("xml") && !ct.startsWith("text/")) {
      return NextResponse.json(
        { error: "That URL is not a video file or an HTML page" },
        { status: 422 }
      );
    }
    const buf = await res.arrayBuffer();
    const html = new TextDecoder().decode(buf.slice(0, MAX_HTML_BYTES));

    for (const candidate of extractVideoCandidates(html)) {
      let abs: URL;
      try {
        abs = new URL(candidate, pageUrl);
      } catch {
        continue;
      }
      try {
        abs = assertPublicHttpUrl(abs.href);
      } catch {
        continue; // skip private/invalid candidates
      }
      const probed = await probeDirect(abs.href);
      if (probed) {
        return NextResponse.json({ ...probed, source: "embedded", pageUrl: pageUrl.href });
      }
    }

    return NextResponse.json(
      { error: "No downloadable video found on that page" },
      { status: 422 }
    );
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return NextResponse.json(
      { error: timedOut ? "The request timed out" : "Could not reach that URL" },
      { status: 504 }
    );
  }
}
