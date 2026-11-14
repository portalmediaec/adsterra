import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface DirectLinkButtonProps {
  url: string;
  label?: string;
  variant?: "default" | "outline" | "cta";
  className?: string;
  /** If true the link opens in a new tab (typical for Smart Direct Links). */
  external?: boolean;
}

/**
 * Renders the configurable "Smart Direct Link" CTA used inside tools and at the
 * end of articles. The destination URL is managed dynamically from the Ad
 * Manager (or overridden per article).
 */
export function DirectLinkButton({
  url,
  label = "Continue",
  variant = "cta",
  className,
  external = true,
}: DirectLinkButtonProps) {
  const cls = cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all",
    "px-6 py-3 text-sm md:text-base shadow-sm hover:shadow-md",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    variant === "cta" &&
      "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98]",
    variant === "outline" &&
      "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
    variant === "default" && "bg-secondary text-secondary-foreground hover:bg-secondary/80",
    className
  );

  if (external) {
    return (
      <a
        href={url}
        target="_blank"
        rel="nofollow sponsored noopener noreferrer"
        className={cls}
      >
        <Download className="h-4 w-4" />
        <span>{label}</span>
        <ArrowRight className="h-4 w-4" />
      </a>
    );
  }

  return (
    <Link href={url} className={cls}>
      <Download className="h-4 w-4" />
      <span>{label}</span>
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}
