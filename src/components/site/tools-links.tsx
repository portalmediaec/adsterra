import Link from "next/link";
import { ToolIcon } from "@/components/site/tool-card";
import type { ToolData } from "@/lib/tools";

/** Compact tool link list used in sidebars for internal linking. */
export function ToolsLinks({
  tools,
  title = "Free Tools",
}: {
  tools: ToolData[];
  title?: string;
}) {
  if (tools.length === 0) return null;
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      <ul className="space-y-2">
        {tools.map((t) => (
          <li key={t.id}>
            <Link
              href={`/tools/${t.slug}`}
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ToolIcon widget={t.widget} className="h-4 w-4 shrink-0" />
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
