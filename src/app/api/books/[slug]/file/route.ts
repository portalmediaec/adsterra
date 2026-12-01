import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

interface Params {
  params: Promise<{ slug: string }>;
}

/**
 * GET /api/books/[slug]/file — stream the book PDF to visitors.
 *
 *  - Inline (default): counts a "view".
 *  - ?download=1: forces the browser download and counts a "download".
 *  - If the book uses an externalUrl, visitors are redirected there.
 *  - Unpublished books are not served.
 */
export async function GET(req: NextRequest, { params }: Params) {
  const { slug } = await params;
  const isDownload = new URL(req.url).searchParams.get("download") === "1";

  const book = await db.book.findUnique({
    where: { slug },
    select: {
      title: true,
      slug: true,
      fileName: true,
      mimeType: true,
      fileData: true,
      externalUrl: true,
      published: true,
    },
  });

  if (!book || !book.published) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Track the interaction (view for inline reads, download for saves).
  await db.book
    .update({
      where: { slug },
      data: isDownload ? { downloads: { increment: 1 } } : { views: { increment: 1 } },
    })
    .catch(() => null);

  if (book.externalUrl && !book.fileData) {
    return NextResponse.redirect(book.externalUrl);
  }

  if (!book.fileData) {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }

  const safeName = `${book.slug}.pdf`;
  return new NextResponse(new Uint8Array(book.fileData), {
    status: 200,
    headers: {
      "Content-Type": book.mimeType || "application/pdf",
      "Content-Length": String(book.fileData.length),
      "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "public, max-age=60",
    },
  });
}
