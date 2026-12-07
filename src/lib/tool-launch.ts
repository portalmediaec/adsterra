import { db } from "@/lib/db";

/**
 * Creates (or reuses) a draft blog post announcing a newly published tool.
 * The draft stays unpublished so the admin can review and hit publish,
 * which also triggers IndexNow submission for the article URL.
 */
export async function createToolAnnouncementDraft(tool: {
  name: string;
  slug: string;
  description: string;
}): Promise<{ created: boolean }> {
  const postSlug = `new-tool-${tool.slug}`;
  const existing = await db.post.findUnique({ where: { slug: postSlug } });
  if (existing) return { created: false };

  const siteName =
    (await db.siteSetting.findUnique({ where: { id: "singleton" } }))?.siteName ?? "ToolHub";

  const techCategory = await db.category.findUnique({ where: { slug: "tech-tools" } });

  const related = await db.tool.findMany({
    where: { published: true, slug: { not: tool.slug } },
    orderBy: [{ order: "asc" }],
    take: 3,
    select: { name: true, slug: true },
  });

  const relatedSection = related.length
    ? [
        "",
        "## More free tools",
        ...related.map((t) => `- [${t.name}](/tools/${t.slug}) - free, no signup required.`),
      ].join("\n")
    : [];

  const title = `New Tool: ${tool.name} - Free Online Tool`;
  const excerptBase =
    tool.description ||
    `Use ${tool.name} for free on ${siteName} - fast, browser-based and no signup required.`;
  const excerpt = `${excerptBase.replace(/\s+$/, "")} Try it now, free and without signup.`.slice(0, 300);

  const content = [
    `We just launched **${tool.name}** on ${siteName}, and you can use it right now for free.`,
    "",
    "## What it does",
    tool.description || `${tool.name} is a fast, browser-based tool built to save you time.`,
    "",
    `## Try it now`,
    `Open the tool page and start using it in seconds: [${tool.name}](/tools/${tool.slug}).`,
    "",
    "No account needed, nothing to install, and it works on both desktop and mobile browsers.",
    relatedSection,
    "",
    "## Why we built it",
    `Every tool on ${siteName} is free, runs instantly and respects your privacy. ${tool.name} follows the same rules: it solves one problem well and gets out of your way.`,
  ]
    .filter((block) => block !== "")
    .join("\n");

  await db.post.create({
    data: {
      title,
      slug: postSlug,
      excerpt,
      content,
      published: false,
      featured: false,
      categoryId: techCategory?.id ?? null,
      metaTitle: title.slice(0, 60),
      metaDescription: excerpt,
    },
  });

  return { created: true };
}
