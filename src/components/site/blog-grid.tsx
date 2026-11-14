"use client";

import * as React from "react";
import { PostCard } from "./post-card";
import { Button } from "@/components/ui/button";

interface GridCategory {
  id: string;
  name: string;
}

interface GridPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  createdAt: string;
  content?: string;
  category: { name: string; color: string | null } | null;
}

interface BlogGridProps {
  posts: GridPost[];
  categories: GridCategory[];
}

export function BlogGrid({ posts, categories }: BlogGridProps) {
  const [active, setActive] = React.useState<string>("all");

  const filtered =
    active === "all" ? posts : posts.filter((p) => p.category?.name && p.category.name === active);

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={active === "all" ? "default" : "outline"}
          onClick={() => setActive("all")}
        >
          All
        </Button>
        {categories.map((c) => (
          <Button
            key={c.id}
            size="sm"
            variant={active === c.name ? "default" : "outline"}
            onClick={() => setActive(c.name)}
          >
            {c.name}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">No articles in this category yet.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}
