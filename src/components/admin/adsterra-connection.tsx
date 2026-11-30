"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Eye,
  KeyRound,
  Link2Off,
  Loader2,
  MousePointerClick,
  Percent,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface DailyPoint {
  date: string;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
}

interface Totals {
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  cpm: number;
  cpc: number;
  ctr: number;
}

interface StatsResponse {
  connected: boolean;
  totals: Totals | null;
  daily: DailyPoint[];
  error?: string;
}

interface ConnectionState {
  connected: boolean;
  keyHint: string | null;
}

/* ------------------------------------------------------------------ */
/* Formatters                                                          */
/* ------------------------------------------------------------------ */

const fmtMoney = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtCompact = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}K`
      : String(Math.round(n));

const fmtPct = (n: number) => `${n.toFixed(2)}%`;

const fmtDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function KpiTile({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-border p-3 ${
        accent ? "border-primary/40 bg-primary/5" : "bg-card"
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export function AdsterraConnection() {
  const [conn, setConn] = React.useState<ConnectionState | null>(null);
  const [stats, setStats] = React.useState<StatsResponse | null>(null);
  const [range, setRange] = React.useState<"7" | "14" | "30">("7");
  const [loadingStats, setLoadingStats] = React.useState(false);
  const [apiKey, setApiKey] = React.useState("");
  const [connecting, setConnecting] = React.useState(false);
  const [disconnecting, setDisconnecting] = React.useState(false);

  const loadConnection = React.useCallback(async () => {
    const res = await fetch("/api/admin/adsterra/key");
    if (!res.ok) return;
    setConn(await res.json());
  }, []);

  const loadStats = React.useCallback(async (days: string) => {
    setLoadingStats(true);
    try {
      const res = await fetch(`/api/admin/adsterra/stats?days=${days}`);
      if (!res.ok) throw new Error("Failed to load stats");
      setStats(await res.json());
    } catch {
      toast.error("Could not load Adsterra stats");
    } finally {
      setLoadingStats(false);
    }
  }, []);

  React.useEffect(() => {
    loadConnection();
  }, [loadConnection]);

  React.useEffect(() => {
    if (conn?.connected) loadStats(range);
  }, [conn?.connected, range, loadStats]);

  const connect = async () => {
    const key = apiKey.trim();
    if (!key) {
      toast.error("Paste your Adsterra API key first");
      return;
    }
    setConnecting(true);
    try {
      const res = await fetch("/api/admin/adsterra/key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: key }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Connection failed");
      toast.success("Adsterra account connected");
      setApiKey("");
      await loadConnection();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Connection failed");
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch("/api/admin/adsterra/key", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast.success("Adsterra account disconnected");
      setStats(null);
      await loadConnection();
    } catch {
      toast.error("Failed to disconnect");
    } finally {
      setDisconnecting(false);
    }
  };

  const refresh = () => {
    loadStats(range);
    toast.success("Refreshing stats…");
  };

  const hasData = Boolean(stats?.totals);
  const daily = (stats?.daily || []).map((p) => ({ ...p, label: fmtDay(p.date) }));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Adsterra Account
              {conn === null ? null : conn.connected ? (
                <Badge className="bg-green-600 text-white">
                  <CheckCircle2 className="mr-1 h-3 w-3" /> Connected {conn.keyHint}
                </Badge>
              ) : (
                <Badge variant="outline">Not connected</Badge>
              )}
            </CardTitle>
            <CardDescription className="mt-1">
              Live publisher stats (revenue, impressions, clicks) pulled directly from the
              Adsterra Publisher API. Read-only.
            </CardDescription>
          </div>
          {conn?.connected && (
            <div className="flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={range}
                onValueChange={(v) => v && setRange(v as "7" | "14" | "30")}
                variant="outline"
                size="sm"
              >
                <ToggleGroupItem value="7" aria-label="Last 7 days">7d</ToggleGroupItem>
                <ToggleGroupItem value="14" aria-label="Last 14 days">14d</ToggleGroupItem>
                <ToggleGroupItem value="30" aria-label="Last 30 days">30d</ToggleGroupItem>
              </ToggleGroup>
              <Button variant="ghost" size="icon" onClick={refresh} aria-label="Refresh stats">
                {loadingStats ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* ---------- Not connected: setup instructions ---------- */}
        {!conn?.connected && (
          <div className="space-y-4">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
              <li>
                Log in to{" "}
                <a
                  href="https://dashboard.adsterra.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-foreground underline underline-offset-2"
                >
                  dashboard.adsterra.com <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                Open <span className="font-medium text-foreground">Profile → API</span> and press{" "}
                <span className="font-medium text-foreground">Generate</span> to create your API key.
              </li>
              <li>Paste the key below. We validate it against Adsterra before saving.</li>
            </ol>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="adsterra-key">API key</Label>
                <Input
                  id="adsterra-key"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="e.g. 8f1c… (from Profile → API)"
                  onKeyDown={(e) => e.key === "Enter" && connect()}
                />
              </div>
              <Button onClick={connect} disabled={connecting} className="sm:w-auto">
                {connecting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <KeyRound className="mr-1 h-4 w-4" />}
                Connect
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The key is stored server-side and never exposed to visitors. Ad codes themselves are
              still managed manually in the slots below — the API is statistics-only.
            </p>
          </div>
        )}

        {/* ---------- Connected: stats dashboard ---------- */}
        {conn?.connected && (
          <>
            {stats?.error && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Could not load stats right now: {stats.error}. Your key is saved — this is
                  usually temporary (network or rate limit).
                </span>
              </div>
            )}

            {loadingStats && !hasData && (
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading stats…
              </div>
            )}

            {hasData && (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                  <KpiTile
                    icon={<DollarSign className="h-3.5 w-3.5" />}
                    label={`Revenue (${range}d)`}
                    value={fmtMoney(stats!.totals!.revenue)}
                    accent
                  />
                  <KpiTile
                    icon={<Eye className="h-3.5 w-3.5" />}
                    label="Impressions"
                    value={fmtCompact(stats!.totals!.impressions)}
                  />
                  <KpiTile
                    icon={<MousePointerClick className="h-3.5 w-3.5" />}
                    label="Clicks"
                    value={fmtCompact(stats!.totals!.clicks)}
                  />
                  <KpiTile
                    icon={<Percent className="h-3.5 w-3.5" />}
                    label="CTR"
                    value={fmtPct(stats!.totals!.ctr || 0)}
                  />
                  <KpiTile
                    icon={<TrendingUp className="h-3.5 w-3.5" />}
                    label="CPM"
                    value={fmtMoney(stats!.totals!.cpm || 0)}
                  />
                </div>

                <div className="rounded-lg border border-border p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Daily revenue
                  </p>
                  {daily.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No data for this period yet — new accounts can take 24–48 h to report.
                    </p>
                  ) : (
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                          <defs>
                            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11 }}
                            stroke="hsl(var(--muted-foreground))"
                            tickLine={false}
                            axisLine={false}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            stroke="hsl(var(--muted-foreground))"
                            tickLine={false}
                            axisLine={false}
                            width={46}
                            tickFormatter={(v: number) => `$${fmtCompact(v)}`}
                          />
                          <ChartTooltip
                            formatter={(value) => [fmtMoney(Number(value)), "Revenue"]}
                            labelFormatter={(l) => String(l)}
                            contentStyle={{
                              borderRadius: 8,
                              border: "1px solid hsl(var(--border))",
                              fontSize: 12,
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="hsl(var(--primary))"
                            strokeWidth={2}
                            fill="url(#revFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </>
            )}

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Cached for 5 minutes. Detailed per-format reports live in your Adsterra dashboard.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={disconnect}
                disabled={disconnecting}
              >
                {disconnecting ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Link2Off className="mr-1 h-4 w-4" />
                )}
                Disconnect
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
