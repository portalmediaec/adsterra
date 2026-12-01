import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-auth";
import { getAdsterraApiKey, setAdsterraApiKey, testAdsterraKey } from "@/lib/adsterra";

/** GET /api/admin/adsterra/key — whether an API key is stored (never returns it). */
export async function GET() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const key = await getAdsterraApiKey();
  return NextResponse.json({
    connected: Boolean(key),
    /** Masked tail for UI display, e.g. "••••e4f2". */
    keyHint: key ? `••••${key.slice(-4)}` : null,
  });
}

/** POST /api/admin/adsterra/key — save + validate a new API key. */
export async function POST(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;

  const body = await req.json().catch(() => null);
  const key = typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
  if (!key) {
    return NextResponse.json({ error: "apiKey is required" }, { status: 400 });
  }
  if (key.length < 8 || key.length > 200) {
    return NextResponse.json({ error: "That does not look like a valid Adsterra API key" }, { status: 400 });
  }

  const test = await testAdsterraKey(key);
  if (!test.ok) {
    return NextResponse.json(
      { ok: false, error: test.message, saved: false },
      { status: 400 }
    );
  }

  await setAdsterraApiKey(key);
  return NextResponse.json({ ok: true, message: test.message, saved: true });
}

/** DELETE /api/admin/adsterra/key — disconnect the account. */
export async function DELETE() {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  await setAdsterraApiKey(null);
  return NextResponse.json({ ok: true });
}
