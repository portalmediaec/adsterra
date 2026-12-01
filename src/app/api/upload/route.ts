import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";
import { MAX_COVER_SIZE, isAllowedImageMime } from "@/lib/books";

/**
 * POST /api/upload — generic image upload for admin editors (covers, logos).
 * Files are stored in the database so they survive redeploys and work on
 * serverless hosts; they are served back at /api/files/{id}.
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

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!isAllowedImageMime(file.type)) {
    return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
  }
  if (file.size > MAX_COVER_SIZE) {
    return NextResponse.json({ error: "Image exceeds the 5 MB limit" }, { status: 413 });
  }

  const stored = await db.uploadedFile.create({
    data: {
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      data: Buffer.from(await file.arrayBuffer()),
    },
    select: { id: true },
  });

  return NextResponse.json({ url: `/api/files/${stored.id}` }, { status: 201 });
}
