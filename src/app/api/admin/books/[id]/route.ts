import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { MAX_PDF_SIZE, isAllowedBookMime } from "@/lib/books";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/admin/books/[id] — update a book (admin only, multipart/form-data).
 * Metadata fields are optional; pass a new `file` to replace the PDF and
 * `removeFile: "true"` + externalUrl to switch to an external source.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;

  const existing = await db.book.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const title = String(form.get("title") || "").trim() || existing.title;
  const externalUrl = String(form.get("externalUrl") || "").trim() || null;
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;
  const removeFile = String(form.get("removeFile") || "") === "true";

  if (hasFile) {
    if (!isAllowedBookMime(file.type, file.name)) {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }
    if (file.size > MAX_PDF_SIZE) {
      return NextResponse.json({ error: "PDF exceeds the 25 MB limit" }, { status: 413 });
    }
  }

  let slug = existing.slug;
  const requestedSlug = String(form.get("slug") || "").trim();
  if (requestedSlug) {
    slug = slugify(requestedSlug) || existing.slug;
    if (slug !== existing.slug) {
      const conflict = await db.book.findUnique({ where: { slug } });
      if (conflict && conflict.id !== id) {
        slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
      }
    }
  }

  const pagesRaw = String(form.get("pages") || "").trim();
  const pages = pagesRaw ? Number.parseInt(pagesRaw, 10) : null;

  const book = await db.book.update({
    where: { id },
    data: {
      title,
      slug,
      author: String(form.get("author") || "").trim() || null,
      description: String(form.get("description") || "").trim() || null,
      category: String(form.get("category") || "").trim() || null,
      language: String(form.get("language") || "es").trim() || "es",
      pages: Number.isFinite(pages) && pages ? pages : null,
      coverImage: String(form.get("coverImage") || "").trim() || null,
      published: String(form.get("published") || String(existing.published)) === "true",
      ...(hasFile
        ? {
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || "application/pdf",
            fileData: Buffer.from(await file.arrayBuffer()),
            externalUrl: null,
          }
        : removeFile
          ? { fileData: null, fileName: "external.pdf", fileSize: 0, mimeType: "application/pdf", externalUrl }
          : { externalUrl: externalUrl ?? existing.externalUrl }),
    },
    select: { id: true, slug: true, title: true },
  });

  return NextResponse.json({ book });
}

/** PATCH /api/admin/books/[id] — quick publish/unpublish toggle (JSON body). */
export async function PATCH(req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const book = await db.book.update({
    where: { id },
    data: { published: !!body.published },
    select: { id: true, published: true },
  }).catch(() => null);

  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ book });
}

/** DELETE /api/admin/books/[id] — delete a book (admin only). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const { id } = await params;

  await db.book.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
