import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { slugify } from "@/lib/slug";
import { MAX_PDF_SIZE, isAllowedBookMime } from "@/lib/books";

/**
 * GET /api/admin/books — list every book (drafts included) with stats.
 */
export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const books = await db.book.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      author: true,
      category: true,
      language: true,
      pages: true,
      coverImage: true,
      fileName: true,
      fileSize: true,
      externalUrl: true,
      views: true,
      downloads: true,
      published: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ books });
}

/**
 * POST /api/admin/books — create a book (admin only, multipart/form-data).
 *
 * Fields:
 *  - title (required), author, description, category, language, pages
 *  - published: "true" | "false"
 *  - coverImage: string URL (optional)
 *  - file: PDF file (required unless externalUrl provided)
 *  - externalUrl: external PDF URL (alternative to file upload)
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const title = String(form.get("title") || "").trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const externalUrl = String(form.get("externalUrl") || "").trim() || null;
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;

  if (!hasFile && !externalUrl) {
    return NextResponse.json(
      { error: "Upload a PDF file or provide an external URL" },
      { status: 400 }
    );
  }

  if (hasFile) {
    if (!isAllowedBookMime(file.type, file.name)) {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }
    if (file.size > MAX_PDF_SIZE) {
      return NextResponse.json({ error: "PDF exceeds the 25 MB limit" }, { status: 413 });
    }
  }

  let slug = slugify(title);
  if (!slug) slug = `book-${Date.now().toString(36)}`;
  const existing = await db.book.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const pagesRaw = String(form.get("pages") || "").trim();
  const pages = pagesRaw ? Number.parseInt(pagesRaw, 10) : null;

  const book = await db.book.create({
    data: {
      title,
      slug,
      author: String(form.get("author") || "").trim() || null,
      description: String(form.get("description") || "").trim() || null,
      category: String(form.get("category") || "").trim() || null,
      language: String(form.get("language") || "es").trim() || "es",
      pages: Number.isFinite(pages) && pages ? pages : null,
      coverImage: String(form.get("coverImage") || "").trim() || null,
      published: String(form.get("published") || "false") === "true",
      externalUrl,
      ...(hasFile
        ? {
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || "application/pdf",
            fileData: Buffer.from(await file.arrayBuffer()),
          }
        : {}),
    },
    select: { id: true, slug: true, title: true },
  });

  return NextResponse.json({ book }, { status: 201 });
}
