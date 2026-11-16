import Link from "next/link";
import { ArrowRight, Clapperboard, FileVideo, Globe, Link2, QrCode, ScanLine, Server, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import type { ToolData } from "@/lib/tools";

export function ToolIcon({ widget, className }: { widget: string; className?: string }) {
  if (widget === "qr-reader") return <ScanLine className={className} />;
  if (widget === "qr-generator") return <QrCode className={className} />;
  if (widget === "video-downloader") return <FileVideo className={className} />;
  if (widget === "domain-generator") return <Globe className={className} />;
  if (widget === "hosting-calculator") return <Server className={className} />;
  if (widget === "link-shortener") return <Link2 className={className} />;
  if (widget === "ai-video-generator") return <Clapperboard className={className} />;
  return <Wrench className={className} />;
}

export function ToolCard({ tool }: { tool: ToolData }) {
  return (
    <Link href={`/tools/${tool.slug}`} className="group" aria-label={`Open ${tool.name}`}>
      <Card className="h-full transition-all group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-3 p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ToolIcon widget={tool.widget} className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-semibold">{tool.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{tool.description}</p>
          </div>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
            Open tool
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

export function ToolsGrid({
  tools,
  className,
}: {
  tools: ToolData[];
  className?: string;
}) {
  if (tools.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        No tools published yet. Create one from the admin panel.
      </p>
    );
  }
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {tools.map((tool) => (
        <ToolCard key={tool.id} tool={tool} />
      ))}
    </div>
  );
}
