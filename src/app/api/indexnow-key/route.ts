import { NextResponse } from "next/server";
import { getIndexNowKey } from "@/lib/indexnow";

/**
 * GET /api/indexnow-key
 *
 * Public IndexNow key endpoint. Returns the key as plain text so it can be
 * used directly as `keyLocation` in IndexNow submissions, and referenced
 * from the admin settings panel.
 */
export async function GET() {
  const key = await getIndexNowKey().catch(() => null);
  if (!key) return new NextResponse(null, { status: 500 });
  return new NextResponse(key, {
    status: 200,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
}
