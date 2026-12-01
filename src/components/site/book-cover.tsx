import { BookOpen } from "lucide-react";

/**
 * Book cover with graceful fallback: shows the uploaded cover when available,
 * otherwise renders a generated placeholder with the title initials.
 */

const GRADIENTS = [
  "from-amber-500 to-orange-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-pink-600",
  "from-purple-500 to-fuchsia-600",
  "from-teal-500 to-cyan-600",
  "from-orange-500 to-red-600",
];

function gradientFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GRADIENTS[hash % GRADIENTS.length];
}

function initialsFor(title: string): string {
  const words = title.trim().split(/\s+/).slice(0, 2);
  return words.map((w) => w.charAt(0).toUpperCase()).join("") || "PDF";
}

export function BookCover({
  slug,
  title,
  coverImage,
  className = "",
  sizesClass = "text-3xl",
}: {
  slug: string;
  title: string;
  coverImage?: string | null;
  className?: string;
  sizesClass?: string;
}) {
  if (coverImage) {
    return (
      <img
        src={coverImage}
        alt={`Cover of ${title}`}
        loading="lazy"
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center bg-gradient-to-br ${gradientFor(slug)} ${className}`}
      aria-hidden="true"
    >
      <BookOpen className="absolute right-2 top-2 h-5 w-5 text-white/40" />
      <span className={`font-black tracking-tight text-white/90 ${sizesClass}`}>
        {initialsFor(title)}
      </span>
      <span className="absolute bottom-2 left-2 right-2 truncate text-center text-[10px] font-medium uppercase tracking-widest text-white/60">
        PDF
      </span>
    </div>
  );
}
