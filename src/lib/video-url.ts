/**
 * URL validation helpers for the video downloader APIs.
 * Blocks SSRF: only public http(s) URLs are allowed.
 */

export class VideoUrlError extends Error {}

function isPrivateIPv4(host: string): boolean {
  const parts = host.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // loopback / private
  if (a === 169 && b === 254) return true; // link-local (incl. cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 168) return true; // private
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast + reserved
  return false;
}

/** Throws VideoUrlError unless raw is a public http(s) URL. */
export function assertPublicHttpUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new VideoUrlError("Invalid URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new VideoUrlError("Only http and https URLs are supported");
  }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new VideoUrlError("Private network URLs are not allowed");
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    if (isPrivateIPv4(host)) throw new VideoUrlError("Private network URLs are not allowed");
  } else if (host.includes(":")) {
    // IPv6
    const low = host.toLowerCase();
    const blocked =
      low === "::1" ||
      low === "::" ||
      low.startsWith("fc") ||
      low.startsWith("fd") ||
      low.startsWith("fe8") ||
      low.startsWith("fe9") ||
      low.startsWith("fea") ||
      low.startsWith("feb") ||
      low.startsWith("::ffff:127.") ||
      low.startsWith("::ffff:10.") ||
      low.startsWith("::ffff:192.168.") ||
      low.startsWith("::ffff:172.16.") ||
      low.startsWith("::ffff:169.254.");
    if (blocked) throw new VideoUrlError("Private network URLs are not allowed");
  }
  return u;
}

/** Best-effort file name from the URL path, falling back to the content type. */
export function guessFileName(u: URL, contentType?: string | null): string {
  const base = decodeURIComponent(u.pathname.split("/").pop() || "").trim();
  if (base && /\.[a-z0-9]{2,5}$/i.test(base)) return base;
  const ct = (contentType || "").toLowerCase();
  const ext = ct.includes("webm")
    ? "webm"
    : ct.includes("ogg")
      ? "ogv"
      : ct.includes("quicktime")
        ? "mov"
        : ct.includes("matroska")
          ? "mkv"
          : ct.includes("x-m4v") || ct.includes("m4v")
            ? "m4v"
            : "mp4";
  return `video-${Date.now()}.${ext}`;
}
