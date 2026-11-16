"use client";

import * as React from "react";
import { Check, Copy, ExternalLink, Globe, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AvailabilityStatus = "idle" | "checking" | "available" | "registered" | "unknown";

interface Suggestion {
  domain: string;
  status: AvailabilityStatus;
}

/** Shape of the JSON returned by public DNS-over-HTTPS resolvers. */
interface DohResponse {
  Status: number;
}

const TLDS = [
  ".com",
  ".net",
  ".org",
  ".io",
  ".dev",
  ".app",
  ".ai",
  ".co",
  ".xyz",
  ".online",
  ".site",
  ".tech",
];

const DEFAULT_TLDS = [".com", ".io", ".dev"];
const MAX_SUGGESTIONS = 24;
const CHECK_CONCURRENCY = 4;
const REQUEST_TIMEOUT_MS = 6000;
const COPIED_FEEDBACK_MS = 1500;

function sanitizeKeyword(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildSuggestions(keyword: string, tlds: string[]): string[] {
  const kw = sanitizeKeyword(keyword);
  if (!kw || tlds.length === 0) return [];

  const cap = kw.charAt(0).toUpperCase() + kw.slice(1);
  const candidates = [
    kw,
    `get${cap}`,
    `my${cap}`,
    `try${cap}`,
    `use${cap}`,
    `${kw}hub`,
    `${kw}ly`,
    `${kw}lab`,
    `${kw}hq`,
    `${kw}flow`,
    `${kw}spot`,
    `${kw}now`,
  ];
  const baseNames: string[] = [];
  for (const name of candidates) {
    if (!baseNames.includes(name)) baseNames.push(name);
  }

  const domains: string[] = [];
  const seen = new Set<string>();
  baseNames.forEach((name, index) => {
    if (domains.length >= MAX_SUGGESTIONS) return;
    const tldsForName = index < 3 ? tlds : [tlds[0]];
    for (const tld of tldsForName) {
      const domain = `${name}${tld}`;
      if (seen.has(domain)) continue;
      seen.add(domain);
      domains.push(domain);
      if (domains.length >= MAX_SUGGESTIONS) break;
    }
  });
  return domains.slice(0, MAX_SUGGESTIONS);
}

/** NS lookup via DNS-over-HTTPS. Status 3 (NXDOMAIN) usually means the domain is unregistered. */
async function checkDomainAvailability(domain: string): Promise<AvailabilityStatus> {
  const name = encodeURIComponent(domain);
  const attempts: Array<{ url: string; headers?: Record<string, string> }> = [
    { url: `https://dns.google/resolve?name=${name}&type=NS` },
    {
      url: `https://cloudflare-dns.com/dns-query?name=${name}&type=NS`,
      headers: { accept: "application/dns-json" },
    },
  ];
  for (const attempt of attempts) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(attempt.url, { signal: controller.signal, headers: attempt.headers });
      const data = (await res.json()) as DohResponse;
      if (data.Status === 3) return "available";
      if (data.Status === 0) return "registered";
      return "unknown";
    } catch {
      // Timeout or network failure — fall through to the next resolver.
    } finally {
      window.clearTimeout(timer);
    }
  }
  return "unknown";
}

function StatusBadge({ status }: { status: AvailabilityStatus }) {
  switch (status) {
    case "idle":
      return <Badge variant="secondary" className="text-[11px]">Queued</Badge>;
    case "checking":
      return (
        <Badge variant="secondary" className="gap-1 text-[11px]">
          <Loader2 className="h-3 w-3 animate-spin" />
          Checking
        </Badge>
      );
    case "available":
      return (
        <Badge className="text-[11px] border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
          Available
        </Badge>
      );
    case "registered":
      return (
        <Badge variant="outline" className="text-[11px] text-muted-foreground">
          Registered
        </Badge>
      );
    case "unknown":
      return (
        <Badge variant="outline" className="text-[11px] text-amber-600">
          Check manually
        </Badge>
      );
  }
}

export function DomainNameGenerator() {
  const [keyword, setKeyword] = React.useState("");
  const [tlds, setTlds] = React.useState<string[]>([...DEFAULT_TLDS]);
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [checking, setChecking] = React.useState(false);
  const [copiedDomain, setCopiedDomain] = React.useState("");

  const runToken = React.useRef<number>(0);

  const sanitizedKeyword = sanitizeKeyword(keyword);
  const availableCount = suggestions.filter((item) => item.status === "available").length;

  /** Replaces one item in the suggestions array immutably. */
  const updateStatus = (domain: string, status: AvailabilityStatus) => {
    setSuggestions((prev) =>
      prev.map((item) => (item.domain === domain ? { ...item, status } : item))
    );
  };

  const toggleTld = (tld: string) => {
    setTlds((prev) =>
      prev.includes(tld) ? prev.filter((item) => item !== tld) : [...prev, tld]
    );
  };

  const runAvailabilityChecks = async (domains: string[], token: number) => {
    setChecking(true);
    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < domains.length && runToken.current === token) {
        const domain = domains[cursor];
        cursor += 1;
        updateStatus(domain, "checking");
        const status = await checkDomainAvailability(domain);
        if (runToken.current !== token) return;
        updateStatus(domain, status);
      }
    };
    const workers = Array.from(
      { length: Math.min(CHECK_CONCURRENCY, domains.length) },
      () => worker()
    );
    await Promise.all(workers);
    if (runToken.current === token) setChecking(false);
  };

  const handleGenerate = () => {
    const clean = sanitizeKeyword(keyword);
    if (clean !== keyword) setKeyword(clean);
    const domains = buildSuggestions(clean, tlds);
    if (domains.length === 0) return;
    runToken.current += 1;
    setSuggestions(domains.map((domain): Suggestion => ({ domain, status: "idle" })));
    void runAvailabilityChecks(domains, runToken.current);
  };

  const handleRecheck = () => {
    if (checking || suggestions.length === 0) return;
    const domains = suggestions.map((item) => item.domain);
    runToken.current += 1;
    void runAvailabilityChecks(domains, runToken.current);
  };

  const handleClear = () => {
    runToken.current += 1;
    setSuggestions([]);
    setCopiedDomain("");
    setChecking(false);
  };

  const handleCopy = (domain: string) => {
    if (!navigator.clipboard) {
      toast.error("Could not copy to clipboard");
      return;
    }
    navigator.clipboard
      .writeText(domain)
      .then(() => {
        setCopiedDomain(domain);
        toast.success(`${domain} copied`);
        window.setTimeout(
          () => setCopiedDomain((current) => (current === domain ? "" : current)),
          COPIED_FEEDBACK_MS
        );
      })
      .catch(() => toast.error("Could not copy to clipboard"));
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <CardTitle>Domain Name Generator</CardTitle>
        </div>
        <CardDescription>
          Turn one keyword into brandable domain ideas and estimate which ones are still free —
          checked entirely in your browser with public DNS.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        {/* Input column */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="domain-keyword">Keyword or brand name</Label>
            <Input
              id="domain-keyword"
              type="text"
              placeholder="e.g. coffeeshop"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              disabled={checking}
            />
          </div>
          <div className="space-y-2">
            <Label>Extensions</Label>
            <div className="flex flex-wrap gap-2">
              {TLDS.map((tld) => {
                const selected = tlds.includes(tld);
                return (
                  <button
                    key={tld}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTld(tld)}
                    className={
                      selected
                        ? "rounded-full border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary"
                        : "rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    }
                  >
                    {tld}
                  </button>
                );
              })}
            </div>
            {tlds.length === 0 && (
              <p className="text-xs text-amber-600">Pick at least one extension</p>
            )}
          </div>
          <Button
            type="button"
            className="w-full"
            onClick={handleGenerate}
            disabled={!sanitizedKeyword || tlds.length === 0 || checking}
          >
            {checking ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking availability…
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" /> Generate names
              </>
            )}
          </Button>
          <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
            <ul className="list-disc space-y-1 pl-4">
              <li>.com is the safest choice for credibility.</li>
              <li>.io, .dev and .tech are popular for developer tools and SaaS.</li>
              <li>Avoid lookalike tricks like 0 for o or 1 for l.</li>
            </ul>
          </div>
        </div>

        {/* Results column */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-1 flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
            {suggestions.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
                <Globe className="h-8 w-8 opacity-40" />
                <span className="text-sm text-muted-foreground">
                  Your domain ideas will appear here
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground" aria-live="polite">
                    {suggestions.length} ideas · {availableCount} look available
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRecheck}
                      disabled={checking}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Re-check
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleClear}
                      disabled={checking}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {suggestions.map((item) => (
                    <div
                      key={item.domain}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background px-3 py-2"
                    >
                      <span className="min-w-0 break-all text-sm font-medium">{item.domain}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <StatusBadge status={item.status} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Copy ${item.domain}`}
                          onClick={() => handleCopy(item.domain)}
                        >
                          {copiedDomain === item.domain ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <a
                          href={`https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(item.domain)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Check ${item.domain} at a registrar`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Availability is estimated with a public DNS lookup — a domain with no DNS records is
            most likely unregistered. Always confirm the final price and availability with your
            registrar before buying.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
