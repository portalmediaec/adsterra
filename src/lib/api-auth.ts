import { getSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export type AdminCheck =
  | { ok: true; email: string }
  | { ok: false; response: NextResponse };

/** Guard for route handlers that mutate admin-only data. */
export async function requireAdminApi(): Promise<AdminCheck> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, email: session.email };
}
