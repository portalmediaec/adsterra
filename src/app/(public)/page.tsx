import Link from "next/link";
import { ArrowRight, Wrench, BookOpen, Zap, Download } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getDirectLink } from "@/lib/ads";
import { ToolsGrid } from "@/components/site/tool-card";
import { getPublishedTools } from "@/lib/tools";
import { BlogGrid } from "@/components/site/blog-grid";
import { BookCover } from "@/components/site/book-cover";
import { DirectLinkButton } from "@/components/ads/DirectLinkButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, directLink] = await Promise.all([getSettings(), getDirectLink()]);

  let posts: Awaited<ReturnType<typeof loadHomeContent>>["posts"] = [];
  let categories: Awaited<ReturnType<typeof loadHomeContent>>["categories"] = [];
  let tools: Awaited<ReturnType<typeof loadHomeContent>>["tools"] = [];
  let books: Awaited<ReturnType<typeof loadHomeContent>>["books"] = [];
  try {
    const content = await loadHomeContent();
    posts = content.posts;
    categories = content.categories;
    tools = content.tools;
    books = content.books;
  } catch (error) {
    // Never break the build: if the DB is unreachable the homepage renders empty.
    console.error("[home] DB unavailable, rendering empty sections:", (error as Error).message);
  }

  const serializedPosts = posts.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    createdAt: p.createdAt.toISOString(),
    content: p.content,
    category: p.category
      ? { name: p.category.name, color: p.category.color }
      : null,
  }));

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-border/60 bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4">
              <Zap className="mr-1 h-3 w-3" /> Free · No sign-up
            </Badge>
            <h1 className="text-balance text-4xl font-black tracking-tight md:text-5xl lg:text-6xl">
              {settings.siteName}
            </h1>
            {settings.tagline && (
              <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">
                {settings.tagline}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/tools">
                  <Wrench className="mr-2 h-4 w-4" /> Try the tools
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="#blog">
                  <BookOpen className="mr-2 h-4 w-4" /> Read the blog
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured tool + Direct Link */}
      <section id="tools" className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Free Online Tools</h2>
            <p className="text-muted-foreground">Fast, free utilities that run right in your browser.</p>
          </div>
          <Badge variant="outline" className="hidden sm:inline-flex">
            100% Free · No signup
          </Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ToolsGrid tools={tools} />
          </div>
          <aside className="flex flex-col gap-4">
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
            <div className="rounded-xl border border-border/60 bg-muted/30 p-5">
              <h3 className="font-semibold">More tools coming</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                A calculator, word counter, and image compressor are on the roadmap.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Calculator", "Word Counter", "Image Compressor"].map((t) => (
                  <Badge key={t} variant="secondary" className="opacity-70">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/30 p-5">
              <h3 className="font-semibold">Remote AI Jobs</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Get paid to train AI models from home. Free to apply, flexible hours, worldwide.
              </p>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link href="/jobs">
                  Explore openings <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </section>

      {/* Books */}
      {books.length > 0 && (
        <section id="books" className="border-t border-border/60">
          <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Free PDF Books</h2>
                <p className="text-muted-foreground">Read online or download from our digital library.</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/books">
                  Browse library <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {books.map((b) => (
                <Link key={b.id} href={`/books/${b.slug}`} className="group">
                  <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border/60 transition-shadow group-hover:shadow-md">
                    <BookCover
                      slug={b.slug}
                      title={b.title}
                      coverImage={b.coverImage}
                      className="aspect-[3/4] w-full"
                      sizesClass="text-3xl"
                    />
                    <div className="flex flex-1 flex-col gap-1.5 p-4">
                      <p className="line-clamp-2 font-semibold leading-snug group-hover:underline">{b.title}</p>
                      <p className="line-clamp-1 text-sm text-muted-foreground">{b.author || "Unknown"}</p>
                      <span className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
                        <Download className="h-3 w-3" /> {b.downloads} downloads
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Blog */}
      <section id="blog" className="border-t border-border/60 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">From the Blog</h2>
              <p className="text-muted-foreground">Guides and resources on tech, productivity & finance.</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="#blog">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <BlogGrid posts={serializedPosts} categories={categories} />
        </div>
      </section>
    </div>
  );
}

/** Homepage data in one pass. Throws only if the DB is unreachable —
 * the caller catches and renders empty sections so builds never fail. */
async function loadHomeContent() {
  const [posts, categories, tools, books] = await Promise.all([
    db.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 9,
      include: { category: true },
    }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    getPublishedTools(),
    db.book.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        slug: true,
        title: true,
        author: true,
        category: true,
        coverImage: true,
        fileSize: true,
        downloads: true,
      },
    }),
  ]);
  return { posts, categories, tools, books };
}
