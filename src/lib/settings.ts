import { db } from "@/lib/db";
import { cache } from "react";

export interface SiteSettings {
  siteName: string;
  tagline: string | null;
  logo: string | null;
  description: string | null;
  pinterest: string | null;
  xUrl: string | null;
  facebook: string | null;
  contactEmail: string | null;
  googleVerification: string | null;
  defaultDirectLink: string | null;
  jobsReferralUrl: string | null;
}

const DEFAULTS: SiteSettings = {
  siteName: "ToolHub",
  tagline: "Free Web Tools & Resource Guides",
  logo: null,
  description: null,
  pinterest: null,
  xUrl: null,
  facebook: null,
  contactEmail: null,
  googleVerification: null,
  defaultDirectLink: null,
  jobsReferralUrl: null,
};

/**
 * Fallback referral URL for the /jobs page (micro1 talent referral program).
 * The admin can override it in /admin → Settings → Monetization.
 */
export const DEFAULT_JOBS_REFERRAL_URL =
  "https://refer.micro1.ai/referral/jobs?referralCode=53b13b90-8596-4257-89ed-b990c3778f26";

/** React-cache wrapper so a single render pass reuses one DB hit.
 * Never throws: at Vercel build time the DB may be briefly unreachable —
 * the site must still build with defaults instead of failing. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const row = await db.siteSetting.findUnique({ where: { id: "singleton" } });
    if (!row) return DEFAULTS;
    return {
      siteName: row.siteName,
      tagline: row.tagline,
      logo: row.logo,
      description: row.description,
      pinterest: row.pinterest,
      xUrl: row.xUrl,
      facebook: row.facebook,
      contactEmail: row.contactEmail,
      googleVerification: row.googleVerification,
      defaultDirectLink: row.defaultDirectLink,
      jobsReferralUrl: row.jobsReferralUrl,
    };
  } catch (error) {
    console.error("[settings] falling back to defaults:", (error as Error).message);
    return DEFAULTS;
  }
});

/** Referral URL used by every Apply/CTA button on the /jobs page. */
export const getJobsReferralUrl = cache(async (): Promise<string> => {
  const settings = await getSettings();
  return settings.jobsReferralUrl?.trim() || DEFAULT_JOBS_REFERRAL_URL;
});
