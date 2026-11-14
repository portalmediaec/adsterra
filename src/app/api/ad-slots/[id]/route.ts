import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";

interface Params {
  params: Promise<{ id: string }>;
}

/** PUT /api/ad-slots/[id] — update code / enabled / device (admin only). */
export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const body = await req.json();

  const existing = await db.adSlot.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const device = ["all", "mobile", "desktop"].includes(body.device) ? body.device : existing.device;

  const updated = await db.adSlot.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      code: typeof body.code === "string" ? body.code : existing.code,
      enabled: typeof body.enabled === "boolean" ? body.enabled : existing.enabled,
      device,
    },
  });
  return NextResponse.json({ slot: updated });
}
