import { NextRequest, NextResponse } from "next/server";
import { getIndexNowKey } from "@/lib/indexnow";

interface Params {
  params: Promise<{ keyfile: string }>;
}

/**
 * GET /api/indexnow-key/{key}.txt
 *
 * Public IndexNow key file. The protocol requires the key to be reachable at
 * /{key}.txt on the site origin; next.config rewrites that exact pattern here,
 * so this route only answers requests whose filename matches the stored key.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { keyfile } = await params;
  const key = await getIndexNowKey().catch(() => null);
  if (!key) return new NextResponse(null, { status: 500 });

  if (decodeURIComponent(keyfile).toLowerCase() !== `${key}.txt`) {
    return new NextResponse(null, { status: 404 });
  }
  return new NextResponse(key, {
    status: 200,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
}
