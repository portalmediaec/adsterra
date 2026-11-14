import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { readingTime } from "@/lib/slug";

interface PostCardPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  createdAt: string | Date;
  category: { name: string; color: string | null } | null;
  content?: string;
}

export function PostCard({ post }: { post: PostCardPost }) {
  const created = new Date(post.createdAt);
  const minutes = readingTime(post.content || post.excerpt || "");
  return (
    <Link href={`/blog/${post.slug}`} className="group block h-full">
      <Card className="h-full overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lg">
        <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
          {post.coverImage ? (            <img
              src={post.coverImage}
              alt={post.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <span className="text-3xl font-black opacity-20">
                {(post.category?.name || "A").charAt(0)}
              </span>
            </div>
          )}
        </div>
        <CardContent className="flex flex-col gap-2 p-4">
          <div className="flex items-center gap-2">
            {post.category && (
              <Badge
                variant="secondary"
                style={post.category.color ? { backgroundColor: post.category.color, color: "#fff" } : undefined}
              >
                {post.category.name}
              </Badge>
            )}
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {minutes} min read
            </span>
          </div>
          <h3 className="line-clamp-2 font-semibold leading-snug transition-colors group-hover:text-primary">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
          )}
          <span className="mt-auto text-xs text-muted-foreground">
            {created.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}
