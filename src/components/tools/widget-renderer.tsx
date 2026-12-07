import { Wrench } from "lucide-react";
import { QrGenerator } from "@/components/tools/qr-generator";
import { QrReader } from "@/components/tools/qr-reader";
import { VideoDownloader } from "@/components/tools/video-downloader";
import { DomainNameGenerator } from "@/components/tools/domain-name-generator";
import { HostingCalculator } from "@/components/tools/hosting-calculator";
import { LinkShortener } from "@/components/tools/link-shortener";
import { AIVideoGenerator } from "@/components/tools/ai-video-generator";

/**
 * Maps a tool's `widget` key (stored in the DB, editable from the admin)
 * to the interactive client component rendered on its page.
 */
export function ToolWidget({ widget }: { widget: string }) {
  switch (widget) {
    case "qr-generator":
      return <QrGenerator />;
    case "qr-reader":
      return <QrReader />;
    case "video-downloader":
      return <VideoDownloader />;
    case "domain-generator":
      return <DomainNameGenerator />;
    case "hosting-calculator":
      return <HostingCalculator />;
    case "link-shortener":
      return <LinkShortener />;
    case "ai-video-generator":
      return <AIVideoGenerator />;
    default:
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-10 text-center">
          <Wrench className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">This tool is coming soon.</p>
        </div>
      );
  }
}
