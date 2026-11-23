import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { getSiteUrl, submitToIndexNow } from "@/lib/indexnow";
import { createToolAnnouncementDraft } from "@/lib/tool-launch";

interface RawFaq {
  question?: unknown;
  answer?: unknown;
}

/** Keep only complete FAQ rows (both question and answer non-empty). */
function parseFaqs(raw: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(raw)) return [];
  const rows: { question: string; answer: string }[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const { question, answer } = item as RawFaq;
    if (typeof question !== "string" || !question.trim()) continue;
    if (typeof answer !== "string" || !answer.trim()) continue;
    rows.push({ question: question.trim(), answer: answer.trim() });
  }
  return rows;
}

function isUniqueConstraintError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
}

/** GET /api/tools — admin list of every tool with its FAQs. */
export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const tools = await db.tool.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: { faqs: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json({ tools });
}

/** POST /api/tools — create a tool (admin only). */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const body = await req.json();
  const name = (body.name as string)?.trim();
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  let slug = (body.slug as string)?.trim();
  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }
  slug = slugify(slug) || slugify(name);
  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }

  const widget = (body.widget as string)?.trim();
  if (!widget) {
    return NextResponse.json({ error: "Widget is required" }, { status: 400 });
  }

  const faqs = parseFaqs(body.faqs);

  try {
    const tool = await db.tool.create({
      data: {
        name,
        slug,
        description: body.description || "",
        widget,
        howTo: body.howTo || "",
        metaTitle: body.metaTitle || null,
        metaDescription: body.metaDescription || null,
        directLinkOverride: body.directLinkOverride || null,
        directLinkLabel: body.directLinkLabel || null,
        published: typeof body.published === "boolean" ? body.published : true,
        order: typeof body.order === "number" ? body.order : 0,
        faqs: { create: faqs.map((faq, index) => ({ ...faq, order: index })) },
      },
      include: { faqs: { orderBy: { order: "asc" } } },
    });

    // Publish pipeline: draft announcement post + IndexNow submission.
    if (tool.published) {
      const siteUrl = getSiteUrl(req);
      await createToolAnnouncementDraft({
        name: tool.name,
        slug: tool.slug,
        description: tool.description,
      }).catch((e) => console.log(`[tool-launch] draft skipped: ${e?.message ?? "unknown"}`));
      await submitToIndexNow(siteUrl, [`${siteUrl}/tools/${tool.slug}`, `${siteUrl}/tools`]);
    }

    return NextResponse.json({ tool }, { status: 201 });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json(
        { error: "A tool with that slug already exists" },
        { status: 409 }
      );
    }
    throw err;
  }
}
