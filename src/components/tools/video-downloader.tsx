"use client";

import * as React from "react";
import { Download, FileVideo, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

interface VideoInfo {
  videoUrl: string;
  fileName: string;
  contentType: string;
  size: number | null;
  source: "direct" | "embedded";
  pageUrl?: string;
}

/** Files larger than this are handed to the browser's native downloader. */
const LARGE_FILE_LIMIT = 150 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

/** Megabytes with one decimal, used for the live download counter. */
function toMb(bytes: number): string {
  return (bytes / 1048576).toFixed(1);
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-all text-right font-medium">{value}</span>
    </div>
  );
}

export function VideoDownloader() {
  const [url, setUrl] = React.useState("");
  const [result, setResult] = React.useState<VideoInfo | null>(null);
  const [fetching, setFetching] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState("");
  const [downloadError, setDownloadError] = React.useState("");
  const [progress, setProgress] = React.useState(0);
  const [received, setReceived] = React.useState(0);
  const [totalBytes, setTotalBytes] = React.useState(0);
  const [previewErrored, setPreviewErrored] = React.useState(false);

  const isLargeFile = result !== null && result.size !== null && result.size > LARGE_FILE_LIMIT;

  const handleFetch = async () => {
    const trimmed = url.trim();
    if (!trimmed || fetching) return;
    setFetching(true);
    setFetchError("");
    setDownloadError("");
    setResult(null);
    setPreviewErrored(false);
    setProgress(0);
    setReceived(0);
    setTotalBytes(0);
    try {
      const res = await fetch("/api/tools/video-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not fetch video info");
      setResult(data as VideoInfo);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not fetch video info";
      setFetchError(message);
      toast.error(message);
    } finally {
      setFetching(false);
    }
  };

  const handleDownload = async () => {
    if (!result || downloading) return;
    setDownloadError("");

    // Large files: let the browser stream it natively (no progress UI in-page).
    if (isLargeFile) {
      const a = document.createElement("a");
      a.href = `/api/tools/video-download?url=${encodeURIComponent(result.videoUrl)}`;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    setDownloading(true);
    setProgress(0);
    setReceived(0);
    setTotalBytes(0);
    try {
      const res = await fetch(`/api/tools/video-download?url=${encodeURIComponent(result.videoUrl)}`);
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error || "Download failed");
      }
      const total = Number(res.headers.get("content-length") || 0);
      setTotalBytes(total);
      if (!res.body) throw new Error("Streaming downloads are not supported in this browser");

      const reader = res.body.getReader();
      const chunks: BlobPart[] = [];
      let receivedBytes = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          receivedBytes += value.byteLength;
          setReceived(receivedBytes);
          setProgress(total ? Math.round((receivedBytes / total) * 100) : 0);
        }
      }

      const blob = new Blob(chunks, { type: result.contentType });
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast.success("Video downloaded");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Download failed";
      setDownloadError(message);
      toast.error(message);
    } finally {
      setDownloading(false);
    }
  };

  const reset = () => {
    setUrl("");
    setResult(null);
    setFetchError("");
    setDownloadError("");
    setProgress(0);
    setReceived(0);
    setTotalBytes(0);
    setPreviewErrored(false);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileVideo className="h-5 w-5 text-primary" />
          <CardTitle>Video Downloader</CardTitle>
        </div>
        <CardDescription>
          Save a video from a direct file link or from any page that exposes video metadata. Paste a
          URL and download it — no signup.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        {/* Input column */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="video-url">Video URL</Label>
            <Input
              id="video-url"
              type="url"
              placeholder="https://example.com/video.mp4"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={fetching}
            />
          </div>
          <Button
            type="button"
            onClick={() => void handleFetch()}
            disabled={!url.trim() || fetching}
            className="w-full"
          >
            {fetching ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Fetching…
              </>
            ) : (
              "Fetch video"
            )}
          </Button>
          {fetchError && <p className="text-sm text-destructive">{fetchError}</p>}
          <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
            Works with direct video links (.mp4, .webm, .mov, .m4v, .ogv) and pages exposing
            og:video metadata — free stock footage sites, self-hosted videos, Wikimedia Commons.
            Platforms that block downloads (YouTube, TikTok, Netflix…) are not supported.
          </div>
        </div>

        {/* Result panel */}
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          {result ? (
            <>
              {!previewErrored && (
                <video
                  controls
                  preload="metadata"
                  src={result.videoUrl}
                  aria-label="Video preview"
                  className="max-h-44 w-full rounded-md bg-black"
                  onError={() => setPreviewErrored(true)}
                />
              )}
              {previewErrored && (
                <div className="flex items-center justify-center rounded-md bg-muted/40 px-3 py-4 text-xs text-muted-foreground">
                  Preview is not available for this video
                </div>
              )}
              <div className="space-y-1.5 text-sm">
                <MetaRow label="File name" value={result.fileName} />
                <MetaRow label="Type" value={result.contentType} />
                <MetaRow label="Size" value={result.size ? formatBytes(result.size) : "Unknown"} />
                <MetaRow
                  label="Source"
                  value={result.source === "embedded" ? "Found via page metadata" : "Direct file link"}
                />
              </div>
              <Button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="w-full"
              >
                {downloading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Downloading…
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" /> Download
                  </>
                )}
              </Button>
              {downloading && (
                <div className="space-y-1">
                  <Progress value={progress} aria-label="Download progress" />
                  <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
                    {toMb(received)} MB{totalBytes ? ` / ${toMb(totalBytes)} MB` : ""}
                  </p>
                </div>
              )}
              {isLargeFile && !downloading && (
                <p className="text-xs text-muted-foreground">Large file — downloading natively</p>
              )}
              {downloadError && <p className="text-sm text-destructive">{downloadError}</p>}
              <Button
                type="button"
                variant="ghost"
                onClick={reset}
                disabled={downloading}
                className="w-full"
              >
                Try another link
              </Button>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
              <FileVideo className="h-8 w-8 opacity-40" />
              <span className="text-sm text-muted-foreground">
                Video information will appear here
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
