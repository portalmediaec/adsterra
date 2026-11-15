"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, Link2, Loader2, QrCode, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** localStorage key for the recent-links list (stored in this browser only). */
const STORAGE_KEY = "toolhub_short_links";
/** Maximum number of recent links kept locally. */
const MAX_STORED = 20;

interface ShortLinkResult {
  code: string;
  url: string;
  clicks: number;
  createdAt: string;
  existing: boolean;
}

interface StoredLink {
  code: string;
  url: string;
  createdAt: string;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-all text-right font-medium">{value}</span>
    </div>
  );
}

function formatCreatedAt(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Keeps only well-formed { code, url, createdAt } entries coming from localStorage. */
function sanitizeStoredLink(value: unknown): StoredLink | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.code !== "string" || record.code.length === 0) return null;
  if (typeof record.url !== "string" || record.url.length === 0) return null;
  return {
    code: record.code,
    url: record.url,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
  };
}

export function LinkShortener() {
  const [url, setUrl] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [result, setResult] = React.useState<ShortLinkResult | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [recent, setRecent] = React.useState<StoredLink[]>([]);
  const [clicksByCode, setClicksByCode] = React.useState<Record<string, number>>({});
  const [origin, setOrigin] = React.useState("");

  const copyTimer = React.useRef<number | null>(null);

  // window.location.origin exists only in the browser.
  React.useEffect(() => {
    setOrigin(window.location.origin);
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const fetchClicks = React.useCallback(async (codes: string[]) => {
    if (codes.length === 0) return;
    try {
      const res = await fetch(`/api/tools/shorten?codes=${encodeURIComponent(codes.join(","))}`);
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as {
        links?: Array<{ code?: string; clicks?: number }>;
      };
      if (!Array.isArray(data.links)) return;
      setClicksByCode((prev) => {
        const next = { ...prev };
        for (const link of data.links ?? []) {
          if (typeof link.code === "string" && typeof link.clicks === "number") {
            next[link.code] = link.clicks;
          }
        }
        return next;
      });
    } catch {
      // Click stats are a nice-to-have — failures stay silent.
    }
  }, []);

  // Load the recent list from localStorage once, then refresh the click counts.
  React.useEffect(() => {
    let items: StoredLink[] = [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed
            .map(sanitizeStoredLink)
            .filter((entry): entry is StoredLink => entry !== null)
            .slice(0, MAX_STORED);
        }
      }
    } catch {
      items = [];
    }
    setRecent(items);
    void fetchClicks(items.map((item) => item.code));
  }, [fetchClicks]);

  // Regenerate the QR code whenever the short link changes.
  React.useEffect(() => {
    if (!result || !origin) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(`${origin}/s/${result.code}`, { width: 160, margin: 1 })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [result, origin]);

  const handleShorten = async () => {
    const trimmed = url.trim();
    setError("");
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("invalid");
    } catch {
      setError("Enter a valid http(s) URL");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/tools/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        url?: string;
        clicks?: number;
        createdAt?: string;
        existing?: boolean;
        error?: string;
      };
      if (!res.ok || typeof data.code !== "string" || data.code.length === 0) {
        throw new Error(data.error || "Could not shorten the link");
      }
      const created: ShortLinkResult = {
        code: data.code,
        url: typeof data.url === "string" ? data.url : trimmed,
        clicks: typeof data.clicks === "number" ? data.clicks : 0,
        createdAt: typeof data.createdAt === "string" ? data.createdAt : new Date().toISOString(),
        existing: data.existing === true,
      };
      setResult(created);
      setQrDataUrl(null);
      toast.success("Short link created");
      const updated = [
        { code: created.code, url: created.url, createdAt: created.createdAt },
        ...recent.filter((item) => item.code !== created.code),
      ].slice(0, MAX_STORED);
      setRecent(updated);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // localStorage unavailable — the in-memory list still works this session.
      }
      void fetchClicks(updated.map((item) => item.code));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not shorten the link";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (value: string, key: string) => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopiedKey(key);
        toast.success("Short link copied");
        if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setCopiedKey(null), 1500);
      })
      .catch(() => toast.error("Could not copy to clipboard"));
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl || !result) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `short-link-${result.code}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleReset = () => {
    setUrl("");
    setResult(null);
    setQrDataUrl(null);
    setError("");
  };

  const handleClearList = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors — clear the local state regardless.
    }
    setRecent([]);
    setClicksByCode({});
    toast.success("Local list cleared — the short links keep working");
  };

  const absoluteShortUrl = result ? `${origin}/s/${result.code}` : "";

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-primary" />
          <CardTitle>Link Shortener</CardTitle>
        </div>
        <CardDescription>
          Turn long URLs into clean short links with click tracking and an instant QR code — free,
          fast, no signup.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        {/* Input column */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shorten-url">Long URL</Label>
            <Input
              id="shorten-url"
              type="url"
              placeholder="https://example.com/very/long/page?utm=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={submitting}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <Button
            type="button"
            onClick={() => void handleShorten()}
            disabled={!url.trim() || submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Shortening…
              </>
            ) : (
              <>
                <Link2 className="mr-2 h-4 w-4" /> Shorten
              </>
            )}
          </Button>
          <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
            Short links redirect instantly (HTTP 302) — no ads, no waiting. Every visit is counted,
            and the QR code is generated locally in your browser.
          </div>
        </div>

        {/* Result panel */}
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          {result ? (
            <>
              <div aria-live="polite" className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Short link</p>
                <p className="break-all text-lg font-semibold text-primary">/s/{result.code}</p>
              </div>
              <div className="space-y-1.5 text-sm">
                <MetaRow label="Destination" value={result.url} />
                <MetaRow label="Clicks" value={String(result.clicks)} />
                <MetaRow label="Created" value={formatCreatedAt(result.createdAt)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" onClick={() => handleCopy(absoluteShortUrl, "result")}>
                  {copiedKey === "result" ? (
                    <Check className="mr-2 h-4 w-4" />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" />
                  )}
                  Copy link
                </Button>
                <a
                  href={absoluteShortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open short link"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4" /> Open
                </a>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-background p-3">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for /s/${result.code}`}
                    className="h-20 w-20 rounded-md"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-md bg-muted/40">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <QrCode className="h-4 w-4 text-primary" /> QR code
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Scan to open this short link on any phone.
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDownloadQr}
                    disabled={!qrDataUrl}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Download PNG
                  </Button>
                </div>
              </div>
              <Button type="button" variant="ghost" onClick={handleReset} className="w-full">
                Shorten another
              </Button>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
              <Link2 className="h-8 w-8 opacity-40" />
              <span className="text-sm text-muted-foreground">
                Your short link will appear here
              </span>
            </div>
          )}
        </div>

        {/* Recent links */}
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold">Your recent links</h3>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {recent.length === 0
                  ? "Links you shorten appear here with live click counts."
                  : `${recent.length} link${recent.length === 1 ? "" : "s"} · stored in this browser only`}
              </p>
            </div>
            {recent.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={handleClearList}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear list
              </Button>
            )}
          </div>
          {recent.length > 0 && (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {recent.map((item) => {
                const clicks = clicksByCode[item.code];
                return (
                  <div
                    key={item.code}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="break-all text-sm font-medium">/s/{item.code}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.url}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="secondary" className="text-[11px]">
                        {clicks === undefined ? "-" : `${clicks} click${clicks === 1 ? "" : "s"}`}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={`Copy /s/${item.code}`}
                        onClick={() => handleCopy(`${origin}/s/${item.code}`, item.code)}
                      >
                        {copiedKey === item.code ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <a
                        href={`${origin}/s/${item.code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open /s/${item.code}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
