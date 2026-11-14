import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";

/** GET /api/ad-slots — admin only (exposes raw ad codes). */
export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const slots = await db.adSlot.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json({ slots });
}
