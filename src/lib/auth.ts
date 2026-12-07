import { cookies } from "next/headers";
import crypto from "node:crypto";

/**
 * Lightweight, dependency-free admin session.
 *
 * We use an HMAC-SHA256 signed cookie instead of a full OAuth library because
 * the admin panel has a single privileged user. Credentials come from env vars
 * (ADMIN_EMAIL / ADMIN_PASSWORD) with safe demo defaults so the app runs out of
 * the box — override them in production.
 */

const COOKIE_NAME = "toolhub_admin";
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days (seconds)

const SECRET =
  process.env.SESSION_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "toolhub-dev-session-secret-change-me";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@toolhub.example";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function hmac(data: string): string {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

interface SessionPayload {
  email: string;
  exp: number; // epoch seconds
}

export function signSession(payload: SessionPayload): string {
  const body = toBase64Url(JSON.stringify(payload));
  return `${body}.${hmac(body)}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = hmac(body);
  // Constant-time-ish comparison
  if (sig.length !== expected.length) return null;
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(fromBase64Url(body)) as SessionPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyCredentials(email: string, password: string): boolean {
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD;
}

export const adminEmail = ADMIN_EMAIL;

export async function setSessionCookie(email: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const token = signSession({ email, exp: expiresAt });
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySession(token);
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
