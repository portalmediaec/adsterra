"use client";

import * as React from "react";
import { Gauge, HardDrive, Server, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Plan {
  id: string;
  name: string;
  price: string;
  storageGB: number;
  bandwidthGB: number;
}

interface ProfilePreset {
  label: string;
  pageviews: string;
  pagesPerVisit: string;
  pageSizeMB: string;
  storageGB: string;
  growthPct: string;
}

const DEFAULT_PLANS: Plan[] = [
  { id: "shared", name: "Shared", price: "3.5", storageGB: 50, bandwidthGB: 100 },
  { id: "vps", name: "VPS", price: "12", storageGB: 100, bandwidthGB: 2000 },
  { id: "cloud", name: "Cloud", price: "25", storageGB: 200, bandwidthGB: 5000 },
  { id: "dedicated", name: "Dedicated", price: "80", storageGB: 1000, bandwidthGB: 10000 },
];

const PRESETS: ProfilePreset[] = [
  {
    label: "Personal blog",
    pageviews: "10000",
    pagesPerVisit: "2",
    pageSizeMB: "1",
    storageGB: "5",
    growthPct: "3",
  },
  {
    label: "Business site",
    pageviews: "50000",
    pagesPerVisit: "3",
    pageSizeMB: "1.5",
    storageGB: "20",
    growthPct: "5",
  },
  {
    label: "Online store",
    pageviews: "200000",
    pagesPerVisit: "5",
    pageSizeMB: "2",
    storageGB: "100",
    growthPct: "8",
  },
  {
    label: "SaaS app",
    pageviews: "1000000",
    pagesPerVisit: "4",
    pageSizeMB: "1",
    storageGB: "250",
    growthPct: "10",
  },
];

/** Parses a string field into a non-negative finite number (0 for empty/invalid input). */
function toNum(v: string): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

function formatGB(gb: number): string {
  if (gb < 1024) return `${Math.round(gb)} GB`;
  return `${(gb / 1024).toFixed(1)} TB`;
}

function formatMoney(n: number): string {
  return `$${n.toFixed(2).replace(/\.00$/, "")}`;
}

type VerdictVariant = "default" | "outline";

interface Verdict {
  label: string;
  className: string;
  variant: VerdictVariant;
}

function getVerdict(bandwidthOk: boolean, storageOk: boolean): Verdict {
  if (bandwidthOk && storageOk) {
    return {
      label: "Meets your needs",
      className: "border-emerald-600/20 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
      variant: "default",
    };
  }
  if (!bandwidthOk && storageOk) {
    return { label: "Low bandwidth", className: "text-amber-600", variant: "outline" };
  }
  if (bandwidthOk && !storageOk) {
    return { label: "Low storage", className: "text-amber-600", variant: "outline" };
  }
  return { label: "Not enough resources", className: "text-amber-600", variant: "outline" };
}

function ProfileField({
  id,
  label,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  step: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full"
      />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3 text-center">
      <div className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-base font-semibold tabular-nums break-words">{value}</div>
    </div>
  );
}

export function HostingCalculator() {
  const [pageviews, setPageviews] = React.useState("50000");
  const [pagesPerVisit, setPagesPerVisit] = React.useState("3");
  const [pageSizeMB, setPageSizeMB] = React.useState("1.5");
  const [storageGB, setStorageGB] = React.useState("20");
  const [growthPct, setGrowthPct] = React.useState("5");
  const [plans, setPlans] = React.useState<Plan[]>(DEFAULT_PLANS);

  const pageviewsNum = toNum(pageviews);
  const pagesPerVisitNum = toNum(pagesPerVisit);
  const pageSizeMBNum = toNum(pageSizeMB);
  const storageGBNum = toNum(storageGB);
  const growthPctNum = toNum(growthPct);

  const { bandwidthNowGB, bandwidth12GB, storage12GB } = React.useMemo(() => {
    const safe = (n: number): number => (Number.isFinite(n) && n >= 0 ? n : 0);
    const growthFactor = Math.pow(1 + growthPctNum / 100, 12);
    const nowGB = safe((pageviewsNum * pagesPerVisitNum * pageSizeMBNum) / 1024);
    return {
      bandwidthNowGB: nowGB,
      bandwidth12GB: safe(nowGB * growthFactor),
      storage12GB: safe(storageGBNum * growthFactor),
    };
  }, [pageviewsNum, pagesPerVisitNum, pageSizeMBNum, storageGBNum, growthPctNum]);

  // Cheapest plan that still covers the 12-month projections. With no demand at all
  // (all-zero inputs) there is nothing meaningful to recommend, so fall back to the none-box.
  const recommended = React.useMemo(() => {
    if (bandwidth12GB <= 0 && storage12GB <= 0) return null;
    const fitting = plans.filter(
      (p) => p.bandwidthGB >= bandwidth12GB && p.storageGB >= storage12GB,
    );
    if (fitting.length === 0) return null;
    return fitting.reduce((best, p) => (toNum(p.price) < toNum(best.price) ? p : best), fitting[0]);
  }, [plans, bandwidth12GB, storage12GB]);

  const applyPreset = (preset: ProfilePreset) => {
    setPageviews(preset.pageviews);
    setPagesPerVisit(preset.pagesPerVisit);
    setPageSizeMB(preset.pageSizeMB);
    setStorageGB(preset.storageGB);
    setGrowthPct(preset.growthPct);
  };

  const updatePlanPrice = (id: string, price: string) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, price } : p)));
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-primary" />
          <CardTitle>Hosting Cost Calculator</CardTitle>
        </div>
        <CardDescription>
          Estimate the bandwidth and storage your website really needs, then compare plan costs —
          every number is editable and nothing leaves your browser.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        {/* Website profile inputs */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Your website profile</h3>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <div className="space-y-3">
            <ProfileField
              id="hc-pageviews"
              label="Monthly pageviews"
              step={1000}
              value={pageviews}
              onChange={setPageviews}
            />
            <ProfileField
              id="hc-pages"
              label="Pages per visit"
              step={1}
              value={pagesPerVisit}
              onChange={setPagesPerVisit}
            />
            <ProfileField
              id="hc-pagesize"
              label="Average page size (MB)"
              step={0.1}
              value={pageSizeMB}
              onChange={setPageSizeMB}
            />
            <ProfileField
              id="hc-storage"
              label="Storage needed (GB)"
              step={1}
              value={storageGB}
              onChange={setStorageGB}
            />
            <ProfileField
              id="hc-growth"
              label="Monthly traffic growth (%)"
              step={1}
              value={growthPct}
              onChange={setGrowthPct}
            />
          </div>
        </div>

        {/* Results */}
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <StatCard
              icon={<Gauge className="h-4 w-4" />}
              label="Bandwidth / mo"
              value={formatGB(bandwidthNowGB)}
            />
            <StatCard
              icon={<TrendingUp className="h-4 w-4" />}
              label="In 12 months"
              value={formatGB(bandwidth12GB)}
            />
            <StatCard
              icon={<HardDrive className="h-4 w-4" />}
              label="Storage in 12 mo"
              value={formatGB(storage12GB)}
            />
          </div>
          <div aria-live="polite">
            {recommended ? (
              <div className="rounded-lg border border-emerald-600/20 bg-emerald-600/10 p-3 text-sm">
                <p className="font-medium">
                  Recommended plan: {recommended.name} — about{" "}
                  {formatMoney(toNum(recommended.price))}/mo
                </p>
                <p className="mt-1 text-muted-foreground">
                  Covers {formatGB(bandwidth12GB)} per month and {formatGB(storage12GB)} of storage,
                  with headroom for spikes.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-amber-600/20 bg-amber-600/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                Your projected traffic goes beyond these reference plans — consider auto-scaling
                cloud hosting and put a CDN in front of your site.
              </div>
            )}
          </div>
        </div>

        {/* Plan comparison */}
        <div className="md:col-span-2 space-y-3">
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead>
                  <TableHead>Storage</TableHead>
                  <TableHead>Bandwidth / mo</TableHead>
                  <TableHead>Price ($ / mo)</TableHead>
                  <TableHead>Yearly</TableHead>
                  <TableHead>Per 1k visits</TableHead>
                  <TableHead>Verdict</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => {
                  const price = toNum(plan.price);
                  const bandwidthOk = plan.bandwidthGB >= bandwidth12GB;
                  const storageOk = plan.storageGB >= storage12GB;
                  const verdict = getVerdict(bandwidthOk, storageOk);
                  return (
                    <TableRow
                      key={plan.id}
                      className={recommended?.id === plan.id ? "bg-emerald-600/5" : undefined}
                    >
                      <TableCell className="font-medium">{plan.name}</TableCell>
                      <TableCell className="tabular-nums">{formatGB(plan.storageGB)}</TableCell>
                      <TableCell className="tabular-nums">{formatGB(plan.bandwidthGB)}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step={0.5}
                          className="h-8 w-24"
                          value={plan.price}
                          onChange={(e) => updatePlanPrice(plan.id, e.target.value)}
                          aria-label={`${plan.name} monthly price`}
                        />
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMoney(price * 12)}</TableCell>
                      <TableCell className="tabular-nums">
                        {pageviewsNum > 0 ? formatMoney(price / (pageviewsNum / 1000)) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={verdict.variant} className={`text-[11px] ${verdict.className}`}>
                          {verdict.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Estimates use average market prices — edit any price to match your provider's quote.
            Unmetered plans still throttle CPU and RAM, and a CDN in front of your site can cut
            bandwidth by 60–90% for static content.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
