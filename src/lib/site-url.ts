/**
 * Public site origin used for canonical URLs, JSON-LD, sitemap and robots.
 *
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL  — set this to the production domain (e.g. https://misitio.com)
 *  2. VERCEL_URL            — auto-provided by Vercel deploys
 *  3. http://localhost:3000 — local development fallback
 */
export function getPublicSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
