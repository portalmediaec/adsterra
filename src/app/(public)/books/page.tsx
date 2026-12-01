import type { Metadata } from "next";
import { db } from "@/lib/db";
import { BooksLibrary, type BookListItem } from "@/components/site/books-library";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Free PDF Books Library",
  description:
    "Browse, read online and download free PDF books. A growing digital library of guides, manuals and ebooks.",
  alternates: { canonical: "/books" },
  openGraph: {
    title: "Free PDF Books Library",
    description: "Read online and download free PDF books from our digital library.",
    url: "/books",
  },
};

export default async function BooksPage() {
  const books = await db.book.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      author: true,
      description: true,
      category: true,
      language: true,
      pages: true,
      fileSize: true,
      coverImage: true,
      views: true,
      downloads: true,
    },
  });

  const serialized: BookListItem[] = books.map((b) => ({
    id: b.id,
    slug: b.slug,
    title: b.title,
    author: b.author,
    category: b.category,
    language: b.language,
    pages: b.pages,
    fileSize: b.fileSize,
    coverImage: b.coverImage,
    downloads: b.downloads,
    views: b.views,
  }));

  // Distinct category labels, alphabetically sorted.
  const categories = Array.from(
    new Set(serialized.map((b) => b.category).filter((c): c is string => !!c))
  ).sort((a, b) => a.localeCompare(b));

  return (
    <div>
      <section className="border-b border-border/60 bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-12 text-center md:px-6 md:py-16">
          <h1 className="text-balance text-3xl font-black tracking-tight md:text-4xl lg:text-5xl">
            Free PDF Books Library
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-pretty text-lg text-muted-foreground">
            Read online or download our growing collection of free ebooks, guides and manuals.
          </p>
        </div>
      </section>

      <div className="py-10">
        <BooksLibrary books={serialized} categories={categories} />
      </div>
    </div>
  );
}
