import { db } from "@/lib/db";

/**
 * Adsterra Publisher API client (read-only statistics).
 *
 * Docs: https://api.adsterra.com/  — endpoint `GET https://api.adsterra.com/pub/v1/stat`
 * Auth: header `api-key: <API key>` (generated in the Adsterra dashboard under
 *       Profile → API → Generate key).
 *
 * The API is read-only: it returns performance stats (revenue, impressions,
 * clicks, conversions, CPM, CTR). It does NOT expose ad code creation or
 * website management, so those stay manual in the admin Ads tab.
 */

export const ADSTERRA_STAT_ENDPOINT = `${(
  process.env.ADSTERRA_API_BASE || "https://api.adsterra.com"
).replace(/\/$/, "")}/pub/v1/stat`;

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
/* Normalisation helpers — Adsterra field names may vary               */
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
    // Unix seconds
    if (typeof raw === "number" && raw > 100_000_000) {
      const d = new Date(raw * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    // Unix milliseconds
    if (typeof raw === "number" && raw > 100_000_000_000) {
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    // "YYYY-MM-DD" or ISO string
    const s = String(raw);
    const m = s.match(/(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  return null;
}

function normalizeRow(row: Row): AdsterraDailyPoint | null {
  const date = pickDate(row, ["date", "day", "day_date", "stat_date"]);
  if (!date) return null;
  return {
    date,
    revenue: pickNumber(row, ["revenue", "earnings", "income", "amount"]),
    impressions: pickNumber(row, ["impressions", "shows", "views"]),
    clicks: pickNumber(row, ["clicks"]),
    conversions: pickNumber(row, ["conversions", "leads", "actions"]),
  };
}

function normalizeTotals(row: Row): AdsterraTotals {
  return {
    revenue: pickNumber(row, ["revenue", "earnings", "income"]),
    impressions: pickNumber(row, ["impressions", "shows"]),
    clicks: pickNumber(row, ["clicks"]),
    conversions: pickNumber(row, ["conversions", "leads"]),
    cpm: pickNumber(row, ["cpm", "ecpm", "cpm_f"]),
    cpc: pickNumber(row, ["cpc", "cpc_f"]),
    ctr: pickNumber(row, ["ctr"]),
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

function buildQuery(dateFrom: Date, dateTo: Date): string {
  const params = new URLSearchParams({
    date_from: String(Math.floor(dateFrom.getTime() / 1000)),
    date_to: String(Math.floor(dateTo.getTime() / 1000)),
  });
  return params.toString();
}

async function rawStatRequest(apiKey: string, dateFrom: Date, dateTo: Date): Promise<unknown> {
  const res = await fetch(`${ADSTERRA_STAT_ENDPOINT}?${buildQuery(dateFrom, dateTo)}`, {
    headers: {
      Accept: "application/json",
      "api-key": apiKey,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error("Invalid or inactive API key");
  }
  if (res.status === 404) {
    // Adsterra answers 404 when the api-key header is missing/invalid.
    throw new Error("Invalid or inactive API key");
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
 * Fetch publisher stats for the last `days` days. Cached for 5 minutes.
 * Never throws — problems are reported via `result.error`.
 */
export async function getAdsterraStats(days: 7 | 14 | 30 = 7): Promise<AdsterraStatsResult> {
  const apiKey = await getAdsterraApiKey();
  if (!apiKey) return { connected: false, totals: null, daily: [] };

  const cacheKey = `${apiKey.slice(-8)}:${days}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.payload;
  }

  const dateTo = new Date();
  const dateFrom = new Date(dateTo.getTime() - days * 24 * 60 * 60 * 1000);

  try {
    const payload = (await rawStatRequest(apiKey, dateFrom, dateTo)) as Row;

    const totalsRaw =
      (payload.totals as Row | undefined) ??
      (payload.total as Row | undefined) ??
      (payload.summary as Row | undefined) ??
      {};

    const rowsRaw =
      (Array.isArray(payload.data) ? (payload.data as Row[]) : undefined) ??
      (Array.isArray(payload.rows) ? (payload.rows as Row[]) : undefined) ??
      (Array.isArray(payload.stats) ? (payload.stats as Row[]) : undefined) ??
      [];

    const daily = rowsRaw
      .map((r) => normalizeRow(r))
      .filter((p): p is AdsterraDailyPoint => p !== null)
      .sort((a, b) => a.date.localeCompare(b.date));

    const result: AdsterraStatsResult = {
      connected: true,
      totals: normalizeTotals(totalsRaw),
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

/** One-shot connection test used when saving a new API key. */
export async function testAdsterraKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  const dateTo = new Date();
  const dateFrom = new Date(dateTo.getTime() - 7 * 24 * 60 * 60 * 1000);
  try {
    await rawStatRequest(apiKey, dateFrom, dateTo);
    return { ok: true, message: "API key validated against Adsterra" };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Could not validate the API key",
    };
  }
}
