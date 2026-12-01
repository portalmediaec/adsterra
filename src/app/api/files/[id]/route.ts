import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/files/[id] — serve a stored uploaded file (images such as covers).
 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;

  const file = await db.uploadedFile.findUnique({
    where: { id },
    select: { fileName: true, mimeType: true, data: true },
  }).catch(() => null);

  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType || "application/octet-stream",
      "Content-Length": String(file.data.length),
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.fileName)}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
