import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-auth";
import { getAdsterraStats } from "@/lib/adsterra";

const VALID_RANGES = [7, 14, 30] as const;

/** GET /api/admin/adsterra/stats?days=7|14|30 — publisher stats (admin only). */
export async function GET(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const rawDays = Number(req.nextUrl.searchParams.get("days") ?? 7);
  const days = (VALID_RANGES as readonly number[]).includes(rawDays)
    ? (rawDays as 7 | 14 | 30)
    : 7;

  const stats = await getAdsterraStats(days);
  return NextResponse.json(stats);
}
