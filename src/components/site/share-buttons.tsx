"use client";

import * as React from "react";
import { Facebook, Twitter, Link2, Check } from "lucide-react";
import { PinterestIcon } from "./icons";
import { Button } from "@/components/ui/button";

interface ShareButtonsProps {
  title: string;
  coverImage?: string | null;
}

export function ShareButtons({ title, coverImage }: ShareButtonsProps) {
  const [url, setUrl] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setUrl(window.location.href);
  }, []);

  const share = (network: "x" | "facebook" | "pinterest") => {
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);
    let shareUrl = "";
    if (network === "x") {
      shareUrl = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
    } else if (network === "facebook") {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    } else {
      const media = coverImage ? encodeURIComponent(coverImage) : "";
      shareUrl = `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}${media ? `&media=${media}` : ""}`;
    }
    window.open(shareUrl, "_blank", "noopener,noreferrer,width=600,height=600");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-muted-foreground">Share:</span>
      <Button size="sm" variant="outline" onClick={() => share("x")} aria-label="Share on X">
        <Twitter className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="outline" onClick={() => share("facebook")} aria-label="Share on Facebook">
        <Facebook className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="outline" onClick={() => share("pinterest")} aria-label="Share on Pinterest">
        <PinterestIcon className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="outline" onClick={copy} aria-label="Copy link">
        {copied ? <Check className="h-4 w-4 text-green-600" /> : <Link2 className="h-4 w-4" />}
      </Button>
    </div>
  );
}
