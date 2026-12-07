import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Download,
  Eye,
  ExternalLink,
  FileText,
  Languages,
  Layers,
} from "lucide-react";
import { db } from "@/lib/db";
import { getPublishedTools } from "@/lib/tools";
import { formatFileSize } from "@/lib/books";
import { BookCover } from "@/components/site/book-cover";
import { ToolsLinks } from "@/components/site/tools-links";
import { ShareButtons } from "@/components/site/share-buttons";
import { AdUnit } from "@/components/ads/AdUnit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const revalidate = 60;

/** Pre-render published books at build time. Never throws so a
 * Vercel build without a reachable DB still succeeds (pages render on demand). */
export async function generateStaticParams() {
  try {
    const books = await db.book.findMany({ where: { published: true }, select: { slug: true } });
    return books.map((b) => ({ slug: b.slug }));
  } catch (error) {
    console.error("[books] generateStaticParams: DB unavailable:", (error as Error).message);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const book = await db.book.findUnique({ where: { slug } });
  if (!book) return {};
  const description =
    book.description?.slice(0, 160) || `Read online or download "${book.title}" for free in PDF.`;
  return {
    title: book.title,
    description,
    openGraph: {
      type: "article",
      title: book.title,
      description,
      url: `/books/${book.slug}`,
      images: book.coverImage ? [{ url: book.coverImage }] : undefined,
      publishedTime: book.createdAt.toISOString(),
    },
    twitter: {
      card: book.coverImage ? "summary_large_image" : "summary",
      title: book.title,
      description,
      images: book.coverImage ? [book.coverImage] : undefined,
    },
    alternates: { canonical: `/books/${book.slug}` },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = await db.book.findUnique({ where: { slug } });

  if (!book || !book.published) notFound();

  const [tools, related] = await Promise.all([
    getPublishedTools(),
    db.book.findMany({
      where: { published: true, id: { not: book.id }, ...(book.category ? { category: book.category } : {}) },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, slug: true, title: true, author: true, category: true, coverImage: true, fileSize: true },
    }),
  ]);

  const fileUrl = `/api/books/${book.slug}/file`;
  const created = new Date(book.createdAt);

  // Structured data for rich results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: book.author ? { "@type": "Person", name: book.author } : undefined,
    inLanguage: book.language,
    numberOfPages: book.pages || undefined,
    bookFormat: "https://schema.org/EBook",
    description: book.description || undefined,
    url: `/books/${book.slug}`,
  };

  return (
    <article className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav
        className="mb-6 flex items-center gap-1 text-sm text-muted-foreground"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/books" className="hover:text-foreground">Books</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="line-clamp-1 text-foreground">{book.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        {/* Main column */}
        <div className="min-w-0">
          <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
            <BookCover
              slug={book.slug}
              title={book.title}
              coverImage={book.coverImage}
              className="aspect-[3/4] w-full rounded-xl border border-border/60 shadow-sm"
              sizesClass="text-5xl"
            />

            <div className="min-w-0">
              {book.category && <Badge variant="secondary" className="mb-3">{book.category}</Badge>}
              <h1 className="text-balance text-2xl font-black leading-tight tracking-tight md:text-4xl">
                {book.title}
              </h1>
              {book.author && (
                <p className="mt-2 text-lg text-muted-foreground">
                  by <span className="font-medium text-foreground">{book.author}</span>
                </p>
              )}

              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {book.pages != null && (
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4" /> {book.pages} pages
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <FileText className="h-4 w-4" /> PDF · {formatFileSize(book.fileSize)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Languages className="h-4 w-4" /> {book.language.toUpperCase()}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />{" "}
                  {created.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye className="h-4 w-4" /> {book.views} reads
                </span>
                <span className="flex items-center gap-1.5">
                  <Download className="h-4 w-4" /> {book.downloads} downloads
                </span>
              </dl>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <a href={`${fileUrl}?download=1`} download>
                    <Download className="mr-2 h-4 w-4" /> Download PDF
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" /> Open in new tab
                  </a>
                </Button>
              </div>
            </div>
          </div>

          {/* Description */}
          {book.description && (
            <section className="mt-10">
              <h2 className="text-xl font-bold tracking-tight">About this book</h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-muted-foreground">
                {book.description}
              </p>
            </section>
          )}

          {/* Embedded reader */}
          <section id="reader" className="mt-10 scroll-mt-24">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold tracking-tight">
              <BookOpen className="h-5 w-5 text-primary" /> Read online
            </h2>
            <div className="overflow-hidden rounded-xl border border-border/60 bg-muted/20">
              <iframe
                src={fileUrl}
                title={`PDF reader — ${book.title}`}
                className="h-[75vh] min-h-[480px] w-full"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              If the viewer does not load in your browser, use "Open in new tab" or download the PDF.
            </p>
          </section>

          {/* Share + back */}
          <div className="mt-10 flex flex-col gap-4 border-t border-border/60 pt-6">
            <ShareButtons title={book.title} coverImage={book.coverImage} />
            <Button asChild variant="ghost" size="sm" className="w-fit">
              <Link href="/books">
                ← Back to library
              </Link>
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          {related.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {book.category ? `More in ${book.category}` : "More books"}
              </h2>
              <div className="space-y-3">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/books/${r.slug}`}
                    className="group flex items-center gap-3 rounded-lg p-1 transition-colors hover:bg-accent"
                  >
                    <BookCover
                      slug={r.slug}
                      title={r.title}
                      coverImage={r.coverImage}
                      className="h-16 w-12 shrink-0 rounded border border-border/60"
                      sizesClass="text-xs"
                    />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-medium leading-snug group-hover:underline">
                        {r.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {r.author || "Unknown author"} · {formatFileSize(r.fileSize)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
              <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
                <Link href="/books">View all books</Link>
              </Button>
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
    </article>
  );
}
