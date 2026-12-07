import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getPublicSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getPublicSiteUrl();
  const lastNow = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: lastNow, changeFrequency: "daily", priority: 1 },
    { url: `${base}/tools`, lastModified: lastNow, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/books`, lastModified: lastNow, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/jobs`, lastModified: lastNow, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cookies`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/contact`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
  ];

  let tools: { slug: string; updatedAt: Date }[] = [];
  let posts: { slug: string; updatedAt: Date }[] = [];
  let books: { slug: string; updatedAt: Date }[] = [];

  try {
    const [t, p, b] = await Promise.all([
      db.tool.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
      db.post.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
      db.book.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    ]);
    tools = t;
    posts = p;
    books = b;
  } catch (error) {
    // Never break the build/sitemap on a transient DB issue.
    console.error("[sitemap] DB unavailable, returning static routes:", (error as Error).message);
  }

  const toolRoutes: MetadataRoute.Sitemap = tools.map((t) => ({
    url: `${base}/tools/${t.slug}`,
    lastModified: t.updatedAt,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const bookRoutes: MetadataRoute.Sitemap = books.map((b) => ({
    url: `${base}/books/${b.slug}`,
    lastModified: b.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...toolRoutes, ...bookRoutes, ...postRoutes];
}
