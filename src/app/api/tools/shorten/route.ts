import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertPublicHttpUrl, VideoUrlError } from "@/lib/video-url";

const MAX_URL_LENGTH = 2048;
const CODE_ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MAX_LIST_CODES = 30;

/** Simple in-memory rate limit: 30 links per hour per IP. */
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.set(ip, recent);
  if (recent.length >= RATE_LIMIT) return true;
  recent.push(now);
  return false;
}

function generateCode(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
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
    return NextResponse.json({ error: "A URL is required" }, { status: 400 });
  }
  if (raw.length > MAX_URL_LENGTH) {
    return NextResponse.json(
      { error: "URL is too long (max 2048 characters)" },
      { status: 400 }
    );
  }

  try {
    assertPublicHttpUrl(raw);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof VideoUrlError ? e.message : "Invalid URL" },
      { status: 400 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many links created — try again in a little while" },
      { status: 429 }
    );
  }

  try {
    // Idempotent: return the existing link for the same destination.
    const existing = await db.shortLink.findFirst({ where: { url: raw } });
    if (existing) {
      return NextResponse.json({
        code: existing.code,
        url: existing.url,
        clicks: existing.clicks,
        createdAt: existing.createdAt.toISOString(),
        existing: true,
      });
    }

    // Create with collision retry (code is unique).
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const link = await db.shortLink.create({
          data: { code: generateCode(), url: raw },
        });
        return NextResponse.json({
          code: link.code,
          url: link.url,
          clicks: link.clicks,
          createdAt: link.createdAt.toISOString(),
          existing: false,
        });
      } catch (e) {
        const isCollision =
          typeof e === "object" &&
          e !== null &&
          "code" in e &&
          (e as { code?: string }).code === "P2002";
        if (!isCollision || attempt === 4) throw e;
      }
    }
    return NextResponse.json(
      { error: "Could not create the short link" },
      { status: 500 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not create the short link" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const codesParam = req.nextUrl.searchParams.get("codes") || "";
  const codes = codesParam
    .split(",")
    .map((c) => c.trim())
    .filter((c) => c.length >= 1 && c.length <= 16 && /^[A-Za-z0-9]+$/.test(c))
    .slice(0, MAX_LIST_CODES);

  if (codes.length === 0) {
    return NextResponse.json({ links: [] });
  }

  try {
    const links = await db.shortLink.findMany({
      where: { code: { in: codes } },
      select: { code: true, url: true, clicks: true, createdAt: true },
    });
    return NextResponse.json({
      links: links.map((l) => ({
        code: l.code,
        url: l.url,
        clicks: l.clicks,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load link stats" },
      { status: 500 }
    );
  }
}
