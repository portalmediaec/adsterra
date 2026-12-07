import { randomBytes } from "crypto";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getPublicSiteUrl } from "@/lib/site-url";

/**
 * IndexNow protocol helpers (https://www.indexnow.org).
 *
 * When a tool or article is published, we submit its URL to the shared
 * IndexNow endpoint (api.indexnow.org) which fans out to Google, Bing,
 * Yandex, Seznam and Naver. The key is public by design and must be
 * served as a plain text file at /{key}.txt on the site origin.
 */

const KEY_HEX_LENGTH = 32;

function generateKey(): string {
  return randomBytes(KEY_HEX_LENGTH / 2).toString("hex");
}

/** Returns the stored IndexNow key, creating one on first use. */
export async function getIndexNowKey(): Promise<string> {
  const settings = await db.siteSetting.findUnique({ where: { id: "singleton" } });
  if (settings?.indexNowKey) return settings.indexNowKey;
  const key = generateKey();
  await db.siteSetting.upsert({
    where: { id: "singleton" },
    update: { indexNowKey: key },
    create: { id: "singleton", indexNowKey: key },
  });
  return key;
}

/** Forces a new random key (used from the admin panel). */
export async function regenerateIndexNowKey(): Promise<string> {
  const key = generateKey();
  await db.siteSetting.upsert({
    where: { id: "singleton" },
    update: { indexNowKey: key },
    create: { id: "singleton", indexNowKey: key },
  });
  return key;
}

/** Best-effort public origin for canonical URLs (env override wins). */
export function getSiteUrl(req: NextRequest): string {
  const envUrl = getPublicSiteUrl();
  if (envUrl !== "http://localhost:3000") return envUrl;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  if (host) return `${proto}://${host}`;
  return envUrl;
}

function isPublicHost(host: string): boolean {
  return host !== "localhost" && host !== "127.0.0.1" && host !== "0.0.0.0" && !host.startsWith("192.168.") && !host.endsWith(".local");
}

/**
 * Submits URLs to IndexNow. Never throws - failures are logged and skipped
 * so publishing content is never blocked by the indexing service.
 */
export async function submitToIndexNow(
  siteUrl: string,
  urls: string[]
): Promise<{ ok: boolean; detail: string }> {
  try {
    const host = new URL(siteUrl).host;
    if (!isPublicHost(host)) {
      return { ok: false, detail: "skipped (non-public host)" };
    }
    const key = await getIndexNowKey();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl}/api/indexnow-key`,
        urlList: urls.slice(0, 100),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const detail = `status ${res.status}`;
    if (res.ok || res.status === 202) {
      console.log(`[indexnow] submitted ${urls.length} URL(s) - ${detail}`);
      return { ok: true, detail };
    }
    console.log(`[indexnow] submission rejected - ${detail}`);
    return { ok: false, detail };
  } catch (e) {
    const detail = e instanceof Error ? e.message : "unknown error";
    console.log(`[indexnow] submit skipped - ${detail}`);
    return { ok: false, detail };
  }
}
