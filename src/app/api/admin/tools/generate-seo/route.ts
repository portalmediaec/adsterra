import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-auth";
import { generateToolSeo } from "@/lib/seo-generator";

/** POST /api/admin/tools/generate-seo - AI-generate SEO content for a tool page. */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  let body: { name?: unknown; description?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 500) : "";
  if (name.length < 2) {
    return NextResponse.json({ error: "Enter the tool name first" }, { status: 400 });
  }

  try {
    const seo = await generateToolSeo({ name, description });
    return NextResponse.json(seo);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not generate SEO content";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
