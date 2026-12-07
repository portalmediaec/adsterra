import { notFound } from "next/navigation";
import Link from "next/link";
import * as React from "react";
import type { Metadata } from "next";
import Markdown from "react-markdown";
import { Calendar, Clock, ChevronRight, ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getAdSlot, getDirectLink } from "@/lib/ads";
import { getPublishedTools } from "@/lib/tools";
import { ToolsLinks } from "@/components/site/tools-links";
import { AdRenderer } from "@/components/ads/AdRenderer";
import { AdUnit } from "@/components/ads/AdUnit";
import { DirectLinkButton } from "@/components/ads/DirectLinkButton";
import { ShareButtons } from "@/components/site/share-buttons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { readingTime, extractToc, slugify, splitMarkdownBlocks, getInArticleAdBlockIndex } from "@/lib/slug";
import type { AdDevice } from "@/lib/ads";
import type { Components } from "react-markdown";

export const revalidate = 60;

/** Pre-render published articles at build time. Never throws so a
 * Vercel build without a reachable DB still succeeds (pages render on demand). */
export async function generateStaticParams() {
  try {
    const posts = await db.post.findMany({ where: { published: true }, select: { slug: true } });
    return posts.map((p) => ({ slug: p.slug }));
  } catch (error) {
    console.error("[blog] generateStaticParams: DB unavailable:", (error as Error).message);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await db.post.findUnique({ where: { slug }, include: { category: true } });
  if (!post) return {};
  const settings = await getSettings();
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || settings.description || "";
  return {
    // Custom meta titles are used verbatim; plain titles get the layout template.
    title: post.metaTitle ? { absolute: post.metaTitle } : post.title,
    description,
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      images: post.coverImage ? [{ url: post.coverImage }] : undefined,
      publishedTime: post.createdAt.toISOString(),
    },
    twitter: {
      card: post.coverImage ? "summary_large_image" : "summary",
      title,
      description,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
    alternates: { canonical: `/blog/${post.slug}` },
  };
}

function reactNodeToText(node: React.ReactNode): string {
  if (node == null || node === false || node === true) return "";
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(reactNodeToText).join("");
  if (typeof node === "object" && "props" in node) {
    return reactNodeToText((node as React.ReactElement).props?.children);
  }
  return "";
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await db.post.findUnique({
    where: { slug },
    include: { category: true },
  });

  if (!post || !post.published) notFound();

  const [settings, inArticleSlot, directLink, tools] = await Promise.all([
    getSettings(),
    getAdSlot("in-article"),
    getDirectLink(post),
    getPublishedTools(),
  ]);

  const minutes = readingTime(post.content);
  const toc = extractToc(post.content);
  const created = new Date(post.createdAt);

  const inArticleEnabled = !!inArticleSlot?.enabled && !!inArticleSlot.code.trim();

  // Pre-compute where the in-article ad goes (after the 2nd paragraph block).
  const blocks = splitMarkdownBlocks(post.content);
  const adBlockIndex = getInArticleAdBlockIndex(post.content);

  const markdownComponents: Components = {
    h2: ({ children }) => {
      const id = slugify(reactNodeToText(children));
      return <h2 id={id} className="scroll-mt-24">{children}</h2>;
    },
    h3: ({ children }) => {
      const id = slugify(reactNodeToText(children));
      return <h3 id={id} className="scroll-mt-24">{children}</h3>;
    },
    img: ({ src, alt }) =>
      src ? (
        <img
          src={typeof src === "string" ? src : ""}
          alt={alt || ""}
          loading="lazy"
          className="mx-auto rounded-lg border border-border/60"
        />
      ) : null,
    a: ({ children, href }) =>
      href ? (
        <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
          {children}
        </a>
      ) : (
        <>{children}</>
      ),
  };

  return (
    <article>
      {/* Breadcrumb */}
      <div className="border-b border-border/60 bg-muted/20">
        <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3 text-sm text-muted-foreground md:px-6">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/#blog" className="hover:text-foreground">Blog</Link>
          {post.category && (
            <>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">{post.category.name}</span>
            </>
          )}
        </nav>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        {/* Header */}
        <header className="mx-auto mb-8 max-w-3xl text-center">
          {post.category && (
            <Badge
              variant="secondary"
              className="mb-3"
              style={post.category.color ? { backgroundColor: post.category.color, color: "#fff" } : undefined}
            >
              {post.category.name}
            </Badge>
          )}
          <h1 className="text-balance text-3xl font-black leading-tight tracking-tight md:text-4xl lg:text-5xl">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">
              {post.excerpt}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {created.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {minutes} min read
            </span>
          </div>
        </header>

        {/* Cover image */}
        {post.coverImage && (
          <div className="mx-auto mb-10 max-w-4xl overflow-hidden rounded-xl border border-border/60">            <img
              src={post.coverImage}
              alt={post.title}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          {/* Content column */}
          <div className="min-w-0">
            <div className="prose prose-lg max-w-none dark:prose-invert">
              {blocks.map((block, i) => (
                <React.Fragment key={i}>
                  <Markdown components={markdownComponents}>{block}</Markdown>
                  {i === adBlockIndex && inArticleEnabled && (
                    <div className="my-8 not-prose">
                      <AdRenderer
                        code={inArticleSlot!.code}
                        enabled
                        device={inArticleSlot!.device as AdDevice}
                        className="flex min-h-[250px] items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 p-2"
                        label="In-article advertisement"
                      />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* End-of-article ad + direct link */}
            <div className="mt-10 space-y-6 not-prose">
              {inArticleEnabled && (
                <AdRenderer
                  code={inArticleSlot!.code}
                  enabled
                  device={inArticleSlot!.device as AdDevice}
                  className="flex min-h-[250px] items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 p-2"
                  label="Advertisement"
                />
              )}
              {directLink && (
                <div className="rounded-xl border border-border/60 bg-muted/30 p-6 text-center">
                  <h3 className="text-lg font-semibold">{post.directLinkLabel || "Recommended Resource"}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Access the full resource mentioned in this article.
                  </p>
                  <div className="mt-4 flex justify-center">
                    <DirectLinkButton url={directLink.url} label={directLink.label} />
                  </div>
                </div>
              )}
            </div>

            {/* Share + back */}
            <div className="mt-10 flex flex-col gap-4 border-t border-border/60 pt-6">
              <ShareButtons title={post.title} coverImage={post.coverImage} />
              <Button asChild variant="ghost" size="sm" className="w-fit">
                <Link href="/#blog">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to blog
                </Link>
              </Button>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
            {toc.length > 0 && (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Table of Contents
                </h2>
                <nav className="space-y-1.5">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`block text-sm text-muted-foreground transition-colors hover:text-foreground ${
                        item.level === 3 ? "pl-4" : ""
                      }`}
                    >
                      {item.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            <ToolsLinks tools={tools} title="Free Tools" />

            <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <AdUnit
                slotKey="sidebar"
                className="flex min-h-[250px] items-center justify-center"
                label="Sidebar advertisement"
              />
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
