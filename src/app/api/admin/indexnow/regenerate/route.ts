import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-auth";
import { regenerateIndexNowKey } from "@/lib/indexnow";

/** POST /api/admin/indexnow/regenerate - force a new IndexNow key (admin only). */
export async function POST() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  try {
    const key = await regenerateIndexNowKey();
    return NextResponse.json({ key });
  } catch {
    return NextResponse.json({ error: "Could not regenerate the IndexNow key" }, { status: 500 });
  }
}
