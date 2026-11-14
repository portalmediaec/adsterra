"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface SearchResult {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  category: { name: string } | null;
}

export function SearchDialog() {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [loading, setLoading] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/posts?all=0`);
        const data = await res.json();
        const term = q.toLowerCase();
        const filtered = (data.posts as SearchResult[]).filter(
          (p) =>
            p.title.toLowerCase().includes(term) ||
            (p.excerpt || "").toLowerCase().includes(term)
        );
        setResults(filtered.slice(0, 8));
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  const go = (slug: string) => {
    setOpen(false);
    setQ("");
    router.push(`/blog/${slug}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent md:w-64"
          aria-label="Search articles"
        >
          <Search className="h-4 w-4" />
          <span className="hidden md:inline">Search articles…</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Search articles</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          placeholder="Type a keyword…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ScrollArea className="max-h-80">
          <div className="flex flex-col gap-1 pr-3">
            {loading && <p className="p-3 text-sm text-muted-foreground">Searching…</p>}
            {!loading && q.trim() && results.length === 0 && (
              <p className="p-3 text-sm text-muted-foreground">No articles found.</p>
            )}
            {!loading &&
              results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => go(r.slug)}
                  className="flex flex-col gap-1 rounded-lg border border-transparent p-3 text-left transition-colors hover:border-border hover:bg-accent"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{r.title}</span>
                    {r.category && (
                      <Badge variant="secondary" className="shrink-0">
                        {r.category.name}
                      </Badge>
                    )}
                  </div>
                  {r.excerpt && (
                    <span className="line-clamp-1 text-xs text-muted-foreground">{r.excerpt}</span>
                  )}
                </button>
              ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
