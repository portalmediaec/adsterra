"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Download, Eye, Search, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { BookCover } from "./book-cover";
import { formatFileSize } from "@/lib/books";

export interface BookListItem {
  id: string;
  slug: string;
  title: string;
  author: string | null;
  description?: string | null;
  category: string | null;
  language: string;
  pages: number | null;
  fileSize: number;
  coverImage: string | null;
  downloads: number;
  views: number;
}

export function BooksLibrary({
  books,
  categories,
}: {
  books: BookListItem[];
  categories: string[];
}) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string>("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      const matchesCategory = category === "all" || b.category === category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        (b.author || "").toLowerCase().includes(q) ||
        (b.category || "").toLowerCase().includes(q) ||
        (b.description || "").toLowerCase().includes(q)
      );
    });
  }, [books, query, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 md:px-6">
      {/* Search + filters */}
      <div className="mb-8 flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, author or topic…"
            className="pl-9"
            aria-label="Search books"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCategory("all")}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              category === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "book" : "books"} available
        </p>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 py-16 text-center">
          <FileText className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="font-medium">No books found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {books.length === 0
              ? "The library is empty for now — check back soon."
              : "Try a different search term or category."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((book) => (
            <Link key={book.id} href={`/books/${book.slug}`} className="group">
              <Card className="h-full overflow-hidden pt-0 transition-shadow group-hover:shadow-md">
                <BookCover
                  slug={book.slug}
                  title={book.title}
                  coverImage={book.coverImage}
                  className="aspect-[3/4] w-full"
                  sizesClass="text-4xl"
                />
                <CardContent className="flex flex-col gap-2 p-4">
                  <div className="flex-1">
                    <h3 className="line-clamp-2 font-semibold leading-snug group-hover:underline">
                      {book.title}
                    </h3>
                    {book.author && (
                      <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{book.author}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {book.category && <Badge variant="secondary">{book.category}</Badge>}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {book.pages ? `${book.pages} pages · ` : ""}
                      {formatFileSize(book.fileSize)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {book.views}
                    </span>
                    <span className="flex items-center gap-1">
                      <Download className="h-3 w-3" /> {book.downloads}
                    </span>
                    <span className="ml-auto flex items-center gap-1 text-primary">
                      <BookOpen className="h-3 w-3" /> Read
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
