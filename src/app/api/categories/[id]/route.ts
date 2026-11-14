import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const body = await req.json();

  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let slug = existing.slug;
  if (typeof body.slug === "string" && body.slug.trim()) {
    slug = slugify(body.slug.trim()) || existing.slug;
    const conflict = await db.category.findUnique({ where: { slug } });
    if (conflict && conflict.id !== id) {
      return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
    }
  }

  const updated = await db.category.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      slug,
      color: body.color ?? existing.color,
    },
  });
  return NextResponse.json({ category: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  await db.category.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
