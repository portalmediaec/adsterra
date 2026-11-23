import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-auth";
import { getIndexNowKey } from "@/lib/indexnow";

/** GET /api/admin/indexnow - current IndexNow key (admin only). */
export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  try {
    const key = await getIndexNowKey();
    return NextResponse.json({ key });
  } catch {
    return NextResponse.json({ error: "Could not load the IndexNow key" }, { status: 500 });
  }
}
