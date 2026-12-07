import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Markdown from "react-markdown";
import { ChevronRight, BookOpen } from "lucide-react";
import { db } from "@/lib/db";
import {
  getToolBySlug,
  getPublishedTools,
  getToolDirectLink,
} from "@/lib/tools";
import { getAdSlot } from "@/lib/ads";
import { getPublicSiteUrl } from "@/lib/site-url";
import { AdUnit } from "@/components/ads/AdUnit";
import { DirectLinkButton } from "@/components/ads/DirectLinkButton";
import { ToolWidget } from "@/components/tools/widget-renderer";
import { ToolsLinks } from "@/components/site/tools-links";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const revalidate = 60;

const SITE_URL = getPublicSiteUrl();

/** Pre-render published tool pages at build time. Never throws so a
 * Vercel build without a reachable DB still succeeds (pages render on demand). */
export async function generateStaticParams() {
  try {
    const tools = await db.tool.findMany({
      where: { published: true },
      select: { slug: true },
    });
    return tools.map((t) => ({ slug: t.slug }));
  } catch (error) {
    console.error("[tools] generateStaticParams: DB unavailable:", (error as Error).message);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) return {};
  const title = tool.metaTitle || tool.name;
  const description = tool.metaDescription || tool.description || "";
  return {
    // Custom meta titles are used verbatim; plain names get the layout template.
    title: tool.metaTitle ? { absolute: tool.metaTitle } : tool.name,
    description,
    openGraph: {
      type: "website",
      title,
      description,
      url: `/tools/${tool.slug}`,
    },
    twitter: { card: "summary", title, description },
    alternates: { canonical: `/tools/${tool.slug}` },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool || !tool.published) notFound();

  const [directLink, allTools, relatedPosts, sidebarSlot] = await Promise.all([
    getToolDirectLink(tool),
    getPublishedTools(),
    db.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { title: true, slug: true },
    }),
    getAdSlot("sidebar"),
  ]);
  const otherTools = allTools.filter((t) => t.id !== tool.id);
  const sidebarAdEnabled = !!sidebarSlot?.enabled && !!sidebarSlot.code.trim();

  // Structured data: WebApplication + FAQPage + BreadcrumbList (rich results).
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: tool.name,
        url: `${SITE_URL}/tools/${tool.slug}`,
        description: tool.metaDescription || tool.description || undefined,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      ...(tool.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: tool.faqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            },
          ]
        : []),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE_URL}/tools` },
          {
            "@type": "ListItem",
            position: 3,
            name: tool.name,
            item: `${SITE_URL}/tools/${tool.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="border-b border-border/60 bg-muted/20">
        <nav
          aria-label="Breadcrumb"
          className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3 text-sm text-muted-foreground md:px-6"
        >
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/tools" className="hover:text-foreground">
            Tools
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">{tool.name}</span>
        </nav>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        {/* Header */}
        <header className="mx-auto mb-10 max-w-3xl text-center">
          <h1 className="text-balance text-3xl font-black leading-tight tracking-tight md:text-4xl lg:text-5xl">
            {tool.name}
          </h1>
          {tool.description && (
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">
              {tool.description}
            </p>
          )}
        </header>

        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          {/* Main column */}
          <div className="min-w-0 space-y-10">
            {/* Interactive widget */}
            <section aria-label={`${tool.name} tool`}>
              <ToolWidget widget={tool.widget} />
            </section>

            {/* How-to content (SEO) */}
            {tool.howTo && (
              <section aria-label="How to use this tool">
                <div className="prose prose-sm sm:prose-base max-w-none dark:prose-invert">
                  <Markdown>{tool.howTo}</Markdown>
                </div>
              </section>
            )}

            {/* FAQ (SEO + rich results) */}
            {tool.faqs.length > 0 && (
              <section aria-label="Frequently asked questions">
                <h2 className="mb-4 text-2xl font-bold tracking-tight">
                  Frequently Asked Questions
                </h2>
                <Accordion type="single" collapsible className="w-full">
                  {tool.faqs.map((f, i) => (
                    <AccordionItem key={i} value={`faq-${i}`}>
                      <AccordionTrigger className="text-left text-base font-medium">
                        {f.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {f.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            )}

            {/* Related articles (internal linking) */}
            {relatedPosts.length > 0 && (
              <section aria-label="Related articles">
                <h2 className="mb-4 text-2xl font-bold tracking-tight">From the Blog</h2>
                <ul className="grid gap-3 sm:grid-cols-3">
                  {relatedPosts.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/blog/${p.slug}`}
                        className="group flex h-full flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 transition-colors hover:border-primary/40 hover:bg-muted/40"
                      >
                        <BookOpen className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium leading-snug group-hover:underline">
                          {p.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
            {directLink && (
              <div className="rounded-xl border border-border/60 bg-muted/30 p-5">
                <h3 className="font-semibold">Recommended Resource</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Get instant access to our free resource pack and templates.
                </p>
                <DirectLinkButton
                  url={directLink.url}
                  label={directLink.label}
                  className="mt-4 w-full"
                />
              </div>
            )}

            {sidebarAdEnabled && (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <AdUnit
                  slotKey="sidebar"
                  className="flex min-h-[250px] items-center justify-center"
                  label="Sidebar advertisement"
                />
              </div>
            )}

            <ToolsLinks tools={otherTools} title="More Free Tools" />
          </aside>
        </div>
      </div>

      {/* Structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
