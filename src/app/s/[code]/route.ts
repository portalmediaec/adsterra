import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Short-link redirect handler: /s/{code} -> stored destination URL.
 * 302 (temporary) so browsers never cache the mapping permanently,
 * and every visit increments the click counter (best-effort).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const fallback = new URL("/tools/link-shortener", req.url);

  const link = await db.shortLink
    .findUnique({
      where: { code },
      select: { id: true, url: true },
    })
    .catch(() => null);

  if (!link) {
    // Unknown code: send the visitor to the tool instead of a dead end.
    return NextResponse.redirect(fallback, 302);
  }

  try {
    await db.shortLink.update({
      where: { id: link.id },
      data: { clicks: { increment: 1 } },
    });
  } catch {
    // Never fail the redirect because of the counter.
  }

  return NextResponse.redirect(link.url, 302);
}
