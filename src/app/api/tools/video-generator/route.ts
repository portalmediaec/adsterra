import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import {
  INDUSTRY_LABELS,
  LANGUAGE_LABELS,
  STYLE_LABELS,
  VIDEO_TYPE_LABELS,
  parseVideoScript,
  sanitizeBrief,
  serializeScript,
  type VideoBrief,
  type VideoScript,
} from "@/lib/video-script";

/** Simple in-memory rate limit: 10 jobs per hour per IP (video rendering is expensive). */
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.set(ip, recent);
  if (recent.length >= RATE_LIMIT) return true;
  recent.push(now);
  return false;
}

const SYSTEM_PROMPT = `You are a senior video marketing strategist and AI video prompt engineer. You turn creative briefs into tight, conversion-focused video scripts and cinematic prompts for AI video generation models. Always respond with a single valid JSON object and nothing else - no markdown fences, no commentary.`;

const SIZE_BY_RATIO: Record<string, string> = {
  "16:9": "1280x720",
  "9:16": "720x1280",
  "1:1": "1024x1024",
};

/** Builds the user prompt for the script-writing LLM call. */
function buildScriptPrompt(brief: VideoBrief): string {
  const sceneCount = brief.duration <= 5 ? 2 : 3;
  const lines = [
    "Creative brief:",
    `- Company: ${brief.companyName} (industry: ${INDUSTRY_LABELS[brief.industry] ?? brief.industry})`,
    `- What they do: ${brief.companyDescription}`,
    `- Target audience: ${brief.audience || "general audience"}`,
  ];
  if (brief.website) lines.push(`- Website: ${brief.website}`);
  if (brief.slogan) lines.push(`- Slogan: ${brief.slogan}`);
  lines.push(
    `- Video goal: ${VIDEO_TYPE_LABELS[brief.videoType] ?? brief.videoType}`,
    `- Visual style: ${STYLE_LABELS[brief.style] ?? brief.style}`,
    `- Aspect ratio: ${brief.aspectRatio}`,
    `- Clip length: ${brief.duration} seconds`,
    `- Script language: ${LANGUAGE_LABELS[brief.language] ?? brief.language} (title, hook, scenes, CTA and hashtags must be written in this language)`
  );
  if (brief.keyMessage) lines.push(`- Key message: ${brief.keyMessage}`);

  if (brief.videoType === "promotional") {
    lines.push(
      "",
      "Promotion details (this is a promotional video - the offer is the hero of the story):",
      `- Offer: ${brief.promo.offer}`,
      brief.promo.promoCode ? `- Promo code: ${brief.promo.promoCode}` : "",
      brief.promo.validity ? `- Validity: ${brief.promo.validity}` : "",
      `- Call to action: ${brief.promo.cta || "Learn more"}`,
      brief.promo.landingUrl ? `- Landing URL: ${brief.promo.landingUrl}` : ""
    );
  }

  lines.push(
    "",
    "Return JSON exactly in this shape:",
    `{
  "title": "catchy video title, in the script language",
  "hook": "one-sentence opening hook, in the script language",
  "scenes": [
    { "visual": "what the viewer sees, in the script language", "voiceover": "spoken line, in the script language", "onScreenText": "short text overlay, in the script language" }
  ],
  "cta": "closing call to action, in the script language",
  "hashtags": ["#example"],
  "videoPrompt": "IN ENGLISH ONLY"
}`,
    "",
    `Rules: exactly ${sceneCount} scenes in "scenes". "hashtags" must contain 5-8 relevant hashtags, each one a quoted JSON string.`,
    `"videoPrompt" is a single flowing paragraph in English, max 120 words, describing the visuals for an AI video generator: subject, action, environment, lighting, camera movement and a ${brief.style} ${brief.aspectRatio} look. Never ask the video model to render text, letters, logos or numbers.`
  );
  return lines.filter((l) => l !== "").join("\n");
}

/**
 * Calls the LLM to turn the brief into a structured script.
 * Throws with a human-readable message on failure.
 */
async function generateScript(brief: VideoBrief): Promise<VideoScript> {
  const zai = await ZAI.create();
  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: SYSTEM_PROMPT },
      { role: "user", content: buildScriptPrompt(brief) },
    ],
    thinking: { type: "disabled" },
  });
  const content: unknown = completion?.choices?.[0]?.message?.content;
  const script = typeof content === "string" ? parseVideoScript(content) : null;
  if (!script) throw new Error("The AI could not write a valid script - please try again");
  return script;
}

/**
 * Enqueues the video generation task with graceful fallbacks:
 * 1. full options (size + duration), 2. no size, 3. fast 5s render.
 * Returns the provider task id, or throws the last error.
 */
async function enqueueVideoTask(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  prompt: string,
  brief: VideoBrief
): Promise<string> {
  const size = SIZE_BY_RATIO[brief.aspectRatio];
  const base = {
    prompt,
    with_audio: false,
    watermark_enabled: false,
  };
  const attempts: Array<Record<string, unknown>> = [];
  if (size) {
    attempts.push({ ...base, quality: brief.quality, size, duration: brief.duration });
  }
  attempts.push({ ...base, quality: brief.quality, duration: brief.duration });
  if (brief.duration !== 5 || brief.quality !== "speed") {
    attempts.push({ ...base, quality: "speed", duration: 5 });
  }

  let lastError: unknown = new Error("Video generation is unavailable right now");
  for (const body of attempts) {
    try {
      const task = await zai.video.generations.create(
        body as Parameters<typeof zai.video.generations.create>[0]
      );
      if (task?.id) return task.id;
      lastError = new Error("The video service returned no task id");
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Video generation failed to start");
}

/** POST /api/tools/video-generator - create a job: script via LLM, then enqueue video render. */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const brief = sanitizeBrief(body);
  if ("error" in brief) {
    return NextResponse.json({ error: brief.error }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many videos requested - please try again in a little while" },
      { status: 429 }
    );
  }

  const job = await db.videoJob.create({
    data: { status: "scripting", brief: JSON.stringify(brief) },
  });

  // Script phase (LLM, ~10-20s).
  let script: VideoScript;
  try {
    script = await generateScript(brief);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not write the script";
    await db.videoJob.update({
      where: { id: job.id },
      data: { status: "failed", error: message },
    });
    return NextResponse.json({
      id: job.id,
      status: "failed",
      script: null,
      videoUrl: null,
      error: message,
      createdAt: job.createdAt.toISOString(),
    });
  }

  await db.videoJob.update({
    where: { id: job.id },
    data: { script: serializeScript(script) },
  });

  // Render phase (enqueue, fast).
  try {
    const zai = await ZAI.create();
    const taskId = await enqueueVideoTask(zai, script.videoPrompt, brief);
    await db.videoJob.update({
      where: { id: job.id },
      data: { taskId, status: "generating" },
    });
    return NextResponse.json({
      id: job.id,
      status: "generating",
      script,
      videoUrl: null,
      error: null,
      createdAt: job.createdAt.toISOString(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Video generation failed to start";
    await db.videoJob.update({
      where: { id: job.id },
      data: { status: "failed", error: message },
    });
    return NextResponse.json({
      id: job.id,
      status: "failed",
      script,
      videoUrl: null,
      error: message,
      createdAt: job.createdAt.toISOString(),
    });
  }
}
