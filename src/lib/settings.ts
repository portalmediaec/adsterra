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
};

/** React-cache wrapper so a single render pass reuses one DB hit. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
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
  };
});
