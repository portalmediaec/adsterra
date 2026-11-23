import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { getSiteUrl, submitToIndexNow } from "@/lib/indexnow";

/**
 * GET /api/posts
 *  - Public visitors: only published posts.
 *  - Admins (authenticated): all posts, optional ?all=1.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  const admin = await requireAdminApi();

  const where = all && admin.ok ? {} : { published: true };

  const posts = await db.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { category: true },
  });

  return NextResponse.json({ posts });
}

/** POST /api/posts — create a draft/post (admin only). */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const body = await req.json();
  const title = (body.title as string)?.trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  let slug = (body.slug as string)?.trim() || slugify(title);
  slug = slugify(slug) || slugify(title);

  // Ensure slug uniqueness.
  const existing = await db.post.findUnique({ where: { slug } });
  if (existing) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const post = await db.post.create({
    data: {
      title,
      slug,
      excerpt: body.excerpt || null,
      content: body.content || "",
      coverImage: body.coverImage || null,
      published: !!body.published,
      featured: !!body.featured,
      metaTitle: body.metaTitle || null,
      metaDescription: body.metaDescription || null,
      directLinkOverride: body.directLinkOverride || null,
      directLinkLabel: body.directLinkLabel || null,
      categoryId: body.categoryId || null,
    },
    include: { category: true },
  });

  // Publish pipeline: submit for indexing when a post is created published.
  if (post.published) {
    const siteUrl = getSiteUrl(req);
    await submitToIndexNow(siteUrl, [`${siteUrl}/blog/${post.slug}`]);
  }

  return NextResponse.json({ post }, { status: 201 });
}
