import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { getSiteUrl, submitToIndexNow } from "@/lib/indexnow";

interface Params {
  params: Promise<{ id: string }>;
}

/** GET /api/posts/[id] — admin fetches a single post (incl. drafts). */
export async function GET(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const post = await db.post.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ post });
}

/** PUT /api/posts/[id] — update a post (admin only). */
export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const body = await req.json();

  const existing = await db.post.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let slug = existing.slug;
  if (typeof body.slug === "string" && body.slug.trim()) {
    slug = slugify(body.slug.trim()) || existing.slug;
  }

  // If slug changed, keep it unique.
  if (slug !== existing.slug) {
    const conflict = await db.post.findUnique({ where: { slug } });
    if (conflict && conflict.id !== id) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    }
  }

  const updated = await db.post.update({
    where: { id },
    data: {
      title: body.title ?? existing.title,
      slug,
      excerpt: body.excerpt ?? existing.excerpt,
      content: body.content ?? existing.content,
      coverImage: body.coverImage ?? existing.coverImage,
      published: body.published ?? existing.published,
      featured: body.featured ?? existing.featured,
      metaTitle: body.metaTitle ?? existing.metaTitle,
      metaDescription: body.metaDescription ?? existing.metaDescription,
      directLinkOverride: body.directLinkOverride ?? existing.directLinkOverride,
      directLinkLabel: body.directLinkLabel ?? existing.directLinkLabel,
      categoryId: body.categoryId === undefined ? existing.categoryId : body.categoryId || null,
    },
    include: { category: true },
  });

  // Publish pipeline: submit for indexing whenever the post ends up published.
  if (updated.published) {
    const siteUrl = getSiteUrl(req);
    await submitToIndexNow(siteUrl, [`${siteUrl}/blog/${updated.slug}`]);
  }

  return NextResponse.json({ post: updated });
}

/** DELETE /api/posts/[id] — delete a post (admin only). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  await db.post.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
