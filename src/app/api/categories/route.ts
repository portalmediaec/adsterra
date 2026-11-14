import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";

/** GET /api/categories — public list. */
export async function GET() {
  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: { where: { published: true } } } } },
  });
  return NextResponse.json({
    categories: categories.map((c) => ({ ...c, postCount: c._count.posts })),
  });
}

/** POST /api/categories — admin create. */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const body = await req.json();
  const name = (body.name as string)?.trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  let slug = (body.slug as string)?.trim() || slugify(name);
  slug = slugify(slug) || slugify(name);

  const conflict = await db.category.findUnique({ where: { slug } });
  if (conflict) {
    return NextResponse.json({ error: "Category slug already exists" }, { status: 409 });
  }

  const category = await db.category.create({
    data: { name, slug, color: body.color || null },
  });
  return NextResponse.json({ category }, { status: 201 });
}
