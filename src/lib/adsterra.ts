import { db } from "@/lib/db";

/**
 * Adsterra Publisher API v3 client (read-only statistics).
 *
 * Base URL:  https://api3.adsterratools.com/publisher
 * Auth:      `X-API-Key` header with the token generated in the Adsterra
 *            dashboard (Profile → API → Generate).
 * Endpoints: - domains.json                       (account sites; used to validate keys)
 *            - stats.json?start_date=YYYY-MM-DD&finish_date=YYYY-MM-DD&group_by=date
 *              → { items: [{ date, impressions, clicks, cpm, ecpm, revenue }], total?, itemCount }
 *
 * The API is read-only: it returns performance stats. It does NOT expose ad
 * code creation or website management, so those stay manual in the admin Ads tab.
 */

export const ADSTERRA_API_BASE = (
  process.env.ADSTERRA_API_BASE || "https://api3.adsterratools.com"
).replace(/\/$/, "");

const STAT_ENDPOINT = `${ADSTERRA_API_BASE}/publisher/stats.json`;
const DOMAINS_ENDPOINT = `${ADSTERRA_API_BASE}/publisher/domains.json`;

export interface AdsterraDailyPoint {
  /** ISO date (YYYY-MM-DD) */
  date: string;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
}

export interface AdsterraTotals {
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  cpm: number;
  cpc: number;
  ctr: number;
}

export interface AdsterraStatsResult {
  connected: boolean;
  totals: AdsterraTotals | null;
  daily: AdsterraDailyPoint[];
  /** Non-fatal fetch/parse problem — key exists but stats could not be loaded. */
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Key storage                                                         */
/* ------------------------------------------------------------------ */

export async function getAdsterraApiKey(): Promise<string | null> {
  try {
    const row = await db.siteSetting.findUnique({
      where: { id: "singleton" },
      select: { adsterraApiKey: true },
    });
    const key = row?.adsterraApiKey?.trim();
    return key ? key : null;
  } catch {
    return null;
  }
}

export async function setAdsterraApiKey(key: string | null): Promise<void> {
  const existing = await db.siteSetting.findUnique({ where: { id: "singleton" } });
  if (!existing) {
    await db.siteSetting.create({ data: { id: "singleton", adsterraApiKey: key } });
  } else {
    await db.siteSetting.update({ where: { id: "singleton" }, data: { adsterraApiKey: key } });
  }
  // Invalidate cached stats whenever the key changes.
  clearAdsterraCache();
}

/* ------------------------------------------------------------------ */
/* Normalisation helpers — tolerate strings/numbers, missing fields    */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>;

function pickNumber(row: Row, aliases: string[]): number {
  for (const name of aliases) {
    const raw = row[name];
    if (raw === undefined || raw === null) continue;
    const n = typeof raw === "number" ? raw : Number(String(raw).replace(/[$,\s]/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function pickDate(row: Row, aliases: string[]): string | null {
  for (const name of aliases) {
    const raw = row[name];
    if (raw === undefined || raw === null) continue;
    if (typeof raw === "number" && raw > 100_000_000) {
      const d = new Date(raw * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    const s = String(raw);
    const m = s.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  return null;
}

function normalizeRow(row: Row): AdsterraDailyPoint | null {
  const date = pickDate(row, ["date", "day", "stat_date"]);
  if (!date) return null;
  return {
    date,
    revenue: pickNumber(row, ["revenue", "earnings"]),
    impressions: pickNumber(row, ["impressions", "impression", "impression_count", "shows"]),
    clicks: pickNumber(row, ["clicks", "click"]),
    conversions: pickNumber(row, ["conversions", "leads", "actions"]),
  };
}

function computeTotals(daily: AdsterraDailyPoint[]): AdsterraTotals {
  const totals = daily.reduce(
    (acc, p) => {
      acc.revenue += p.revenue;
      acc.impressions += p.impressions;
      acc.clicks += p.clicks;
      acc.conversions += p.conversions;
      return acc;
    },
    { revenue: 0, impressions: 0, clicks: 0, conversions: 0 }
  );
  return {
    ...totals,
    cpm: totals.impressions > 0 ? (totals.revenue / totals.impressions) * 1000 : 0,
    cpc: totals.clicks > 0 ? totals.revenue / totals.clicks : 0,
    ctr: totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0,
  };
}

/* ------------------------------------------------------------------ */
/* In-memory cache (5 minutes) to avoid hammering the Adsterra API     */
/* ------------------------------------------------------------------ */

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; payload: AdsterraStatsResult }>();

export function clearAdsterraCache(): void {
  cache.clear();
}

/* ------------------------------------------------------------------ */
/* Fetch + normalise                                                   */
/* ------------------------------------------------------------------ */

function toDateParam(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function apiGet(apiKey: string, url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-API-Key": apiKey,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error("Invalid or inactive API key");
  }
  if (res.status === 422) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message || "Adsterra rejected the request parameters");
  }
  if (res.status === 429) {
    throw new Error("Adsterra API rate limit reached — try again in a minute");
  }
  if (!res.ok) {
    throw new Error(`Adsterra API responded with HTTP ${res.status}`);
  }

  try {
    return await res.json();
  } catch {
    throw new Error("Adsterra API returned a non-JSON response");
  }
}

/**
 * Fetch publisher stats for the last `days` days, grouped by day.
 * Cached for 5 minutes. Never throws — problems are reported via `result.error`.
 */
export async function getAdsterraStats(days: 7 | 14 | 30 = 7): Promise<AdsterraStatsResult> {
  const apiKey = await getAdsterraApiKey();
  if (!apiKey) return { connected: false, totals: null, daily: [] };

  const cacheKey = `${apiKey.slice(-8)}:${days}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.payload;
  }

  const now = new Date();
  const dateFrom = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const url = `${STAT_ENDPOINT}?start_date=${toDateParam(dateFrom)}&finish_date=${toDateParam(now)}&group_by=date`;

  try {
    const payload = (await apiGet(apiKey, url)) as Row;
    const items = Array.isArray(payload.items) ? (payload.items as Row[]) : [];

    const daily = items
      .map((r) => normalizeRow(r))
      .filter((p): p is AdsterraDailyPoint => p !== null)
      .sort((a, b) => a.date.localeCompare(b.date));

    const result: AdsterraStatsResult = {
      connected: true,
      totals: computeTotals(daily),
      daily,
    };

    cache.set(cacheKey, { at: Date.now(), payload: result });
    return result;
  } catch (err) {
    return {
      connected: true,
      totals: null,
      daily: [],
      error: err instanceof Error ? err.message : "Failed to reach the Adsterra API",
    };
  }
}

/**
 * One-shot connection test used when saving a new API key.
 * `domains.json` is the lightest authenticated endpoint — a 200 means the key works.
 */
export async function testAdsterraKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  try {
    const payload = (await apiGet(apiKey, DOMAINS_ENDPOINT)) as Row;
    const count = Array.isArray(payload.items) ? payload.items.length : 0;
    return {
      ok: true,
      message:
        count > 0
          ? `API key validated — ${count} website(s) found in your Adsterra account`
          : "API key validated — no websites registered yet",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Could not validate the API key",
    };
  }
}
