/**
 * Shared helpers for the AI Video Generator tool:
 * brief sanitising, script parsing and label maps used to build the LLM prompt.
 */

export interface VideoBriefPromo {
  offer: string;
  promoCode: string;
  validity: string;
  cta: string;
  landingUrl: string;
}

export interface VideoBrief {
  companyName: string;
  industry: string;
  companyDescription: string;
  audience: string;
  website: string;
  slogan: string;
  videoType: string;
  style: string;
  aspectRatio: string;
  duration: number;
  quality: "speed" | "quality";
  language: string;
  keyMessage: string;
  promo: VideoBriefPromo;
}

export interface VideoScriptScene {
  visual: string;
  voiceover: string;
  onScreenText: string;
}

export interface VideoScript {
  title: string;
  hook: string;
  scenes: VideoScriptScene[];
  cta: string;
  hashtags: string[];
  videoPrompt: string;
}

export const INDUSTRY_OPTIONS = [
  "ecommerce",
  "saas",
  "restaurant",
  "fitness",
  "beauty",
  "realestate",
  "education",
  "agency",
  "technology",
  "healthcare",
  "fashion",
  "entertainment",
  "nonprofit",
  "other",
] as const;

export const INDUSTRY_LABELS: Record<string, string> = {
  ecommerce: "E-commerce / Retail",
  saas: "SaaS / Software",
  restaurant: "Restaurant / Food",
  fitness: "Fitness / Wellness",
  beauty: "Beauty / Cosmetics",
  realestate: "Real Estate",
  education: "Education / Courses",
  agency: "Agency / Services",
  technology: "Technology / Electronics",
  healthcare: "Healthcare",
  fashion: "Fashion / Apparel",
  entertainment: "Entertainment / Media",
  nonprofit: "Non-profit",
  other: "Other",
};

export const VIDEO_TYPE_OPTIONS = [
  "promotional",
  "product-launch",
  "brand-awareness",
  "explainer",
  "event",
  "social-ad",
] as const;

export const VIDEO_TYPE_LABELS: Record<string, string> = {
  promotional: "Promotional video (offer / discount)",
  "product-launch": "Product launch",
  "brand-awareness": "Brand awareness",
  explainer: "Explainer / Tutorial",
  event: "Event / Announcement",
  "social-ad": "Social media ad",
};

export const STYLE_LABELS: Record<string, string> = {
  cinematic: "Cinematic",
  dynamic: "Modern & dynamic",
  minimal: "Minimal & elegant",
  playful: "Playful & colorful",
  futuristic: "Tech & futuristic",
};

export const ASPECT_OPTIONS = ["16:9", "9:16", "1:1"] as const;

export const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  it: "Italian",
};

/** Clip a string to a maximum length, trimming surrounding whitespace first. */
function cap(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/**
 * Validates and normalises the raw request body into a VideoBrief.
 * Returns an error message instead of throwing.
 */
export function sanitizeBrief(body: unknown): VideoBrief | { error: string } {
  if (typeof body !== "object" || body === null) {
    return { error: "Invalid request body" };
  }
  const b = body as Record<string, unknown>;

  const companyName = cap(b.companyName, 80);
  if (companyName.length < 2) return { error: "Company name is required (2-80 characters)" };

  const industry = cap(b.industry, 40);
  if (!(INDUSTRY_OPTIONS as readonly string[]).includes(industry)) {
    return { error: "Choose a valid industry" };
  }

  const companyDescription = cap(b.companyDescription, 1000);
  if (companyDescription.length < 10) {
    return { error: "Describe what your company does (at least 10 characters)" };
  }

  const videoType = cap(b.videoType, 30);
  if (!(VIDEO_TYPE_OPTIONS as readonly string[]).includes(videoType)) {
    return { error: "Choose a valid video type" };
  }

  const style = cap(b.style, 20);
  if (!(style in STYLE_LABELS)) return { error: "Choose a valid visual style" };

  const aspectRatio = cap(b.aspectRatio, 6);
  if (!(ASPECT_OPTIONS as readonly string[]).includes(aspectRatio as (typeof ASPECT_OPTIONS)[number])) {
    return { error: "Choose a valid aspect ratio" };
  }

  const durationRaw = typeof b.duration === "number" ? b.duration : NaN;
  const duration = durationRaw === 10 ? 10 : 5;

  const quality = b.quality === "quality" ? "quality" : "speed";

  const language = cap(b.language, 5);
  if (!(language in LANGUAGE_LABELS)) return { error: "Choose a valid script language" };

  const promoRaw = (typeof b.promo === "object" && b.promo !== null ? b.promo : {}) as Record<string, unknown>;
  const promo: VideoBriefPromo = {
    offer: cap(promoRaw.offer, 120),
    promoCode: cap(promoRaw.promoCode, 40),
    validity: cap(promoRaw.validity, 120),
    cta: cap(promoRaw.cta, 60),
    landingUrl: cap(promoRaw.landingUrl, 300),
  };
  if (videoType === "promotional" && promo.offer.length < 2) {
    return { error: "Describe the promotion offer (e.g. 50% OFF first month)" };
  }

  return {
    companyName,
    industry,
    companyDescription,
    audience: cap(b.audience, 300),
    website: cap(b.website, 200),
    slogan: cap(b.slogan, 120),
    videoType,
    style,
    aspectRatio,
    duration,
    quality,
    language,
    keyMessage: cap(b.keyMessage, 300),
    promo,
  };
}

/** Extracts the first balanced JSON object found in a raw LLM response. */
function extractJsonObject(raw: string): unknown {
  const cleaned = raw.replace(/```json/gi, "```").trim();
  const start = cleaned.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = cleaned.slice(start, i + 1);
        try {
          return JSON.parse(slice);
        } catch {
          // Repair common LLM slip: bare #hashtag tokens left unquoted in arrays.
          const repaired = slice.replace(/([{,\[]\s*)(#[A-Za-z0-9_]+)/g, '$1"$2"');
          try {
            return JSON.parse(repaired);
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

/** Validates the raw LLM output into a well-formed VideoScript, or null. */
export function parseVideoScript(raw: unknown): VideoScript | null {
  if (typeof raw === "string") raw = extractJsonObject(raw);
  if (typeof raw !== "object" || raw === null) return null;
  const s = raw as Record<string, unknown>;

  const title = cap(s.title, 160);
  const videoPrompt = cap(s.videoPrompt, 1200);
  if (!title || !videoPrompt) return null;

  const scenesRaw = Array.isArray(s.scenes) ? s.scenes.slice(0, 6) : [];
  const scenes: VideoScriptScene[] = [];
  for (const item of scenesRaw) {
    if (typeof item !== "object" || item === null) continue;
    const sc = item as Record<string, unknown>;
    scenes.push({
      visual: cap(sc.visual, 400),
      voiceover: cap(sc.voiceover, 400),
      onScreenText: cap(sc.onScreenText, 120),
    });
  }
  if (scenes.length === 0) return null;

  const hashtags = (Array.isArray(s.hashtags) ? s.hashtags : [])
    .map((h) => cap(h, 40))
    .filter((h) => h.length > 0)
    .slice(0, 8);

  return {
    title,
    hook: cap(s.hook, 300),
    scenes,
    cta: cap(s.cta, 200),
    hashtags,
    videoPrompt,
  };
}

/** Serialises a VideoScript for storage in the database. */
export function serializeScript(script: VideoScript): string {
  return JSON.stringify(script);
}

/** Parses the stored script JSON defensively. */
export function deserializeScript(value: string | null): VideoScript | null {
  if (!value) return null;
  try {
    return parseVideoScript(JSON.parse(value));
  } catch {
    return null;
  }
}
