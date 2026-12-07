import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { getSiteUrl, submitToIndexNow } from "@/lib/indexnow";
import { createToolAnnouncementDraft } from "@/lib/tool-launch";

interface Params {
  params: Promise<{ id: string }>;
}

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

/** GET /api/tools/[id] — admin fetches a single tool incl. FAQs. */
export async function GET(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const tool = await db.tool.findUnique({
    where: { id },
    include: { faqs: { orderBy: { order: "asc" } } },
  });
  if (!tool) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ tool });
}

/** PUT /api/tools/[id] — update a tool and atomically replace its FAQs (admin only). */
export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  const body = await req.json();

  const existing = await db.tool.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const name =
    typeof body.name === "string" && body.name.trim() ? body.name.trim() : existing.name;
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  let slug = existing.slug;
  if (typeof body.slug === "string" && body.slug.trim()) {
    slug = slugify(body.slug.trim()) || existing.slug;
  }
  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }

  const widget =
    typeof body.widget === "string" && body.widget.trim() ? body.widget.trim() : existing.widget;
  if (!widget) {
    return NextResponse.json({ error: "Widget is required" }, { status: 400 });
  }

  const faqs = parseFaqs(body.faqs);

  try {
    const tool = await db.$transaction(async (tx) => {
      await tx.tool.update({
        where: { id },
        data: {
          name,
          slug,
          widget,
          description: body.description ?? existing.description,
          howTo: body.howTo ?? existing.howTo,
          metaTitle: body.metaTitle ?? existing.metaTitle,
          metaDescription: body.metaDescription ?? existing.metaDescription,
          directLinkOverride: body.directLinkOverride ?? existing.directLinkOverride,
          directLinkLabel: body.directLinkLabel ?? existing.directLinkLabel,
          published: typeof body.published === "boolean" ? body.published : existing.published,
          order: typeof body.order === "number" ? body.order : existing.order,
        },
      });
      await tx.toolFaq.deleteMany({ where: { toolId: id } });
      for (const [index, faq] of faqs.entries()) {
        await tx.toolFaq.create({
          data: { toolId: id, question: faq.question, answer: faq.answer, order: index },
        });
      }
      return tx.tool.findUnique({
        where: { id },
        include: { faqs: { orderBy: { order: "asc" } } },
      });
    });

    if (!tool) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Publish pipeline: ensure the announcement draft exists and submit for indexing.
    if (tool.published) {
      const siteUrl = getSiteUrl(req);
      await createToolAnnouncementDraft({
        name: tool.name,
        slug: tool.slug,
        description: tool.description,
      }).catch((e) => console.log(`[tool-launch] draft skipped: ${e?.message ?? "unknown"}`));
      await submitToIndexNow(siteUrl, [`${siteUrl}/tools/${tool.slug}`]);
    }

    return NextResponse.json({ tool });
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

/** DELETE /api/tools/[id] — delete a tool (FAQs cascade automatically). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;
  await db.tool.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
