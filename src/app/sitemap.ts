import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories, settings] = await Promise.all([
    db.post.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ select: { slug: true, updatedAt: true } }),
    getSettings(),
  ]);

  const base = "https://example.com";
  const lastNow = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: lastNow, changeFrequency: "daily", priority: 1 },
    { url: `${base}/privacy`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cookies`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/contact`, lastModified: lastNow, changeFrequency: "yearly", priority: 0.3 },
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // Tools anchor + categories are surfaced via the home page; we keep sitemap lean.
  void settings;
  void categories;

  return [...staticRoutes, ...postRoutes];
}
