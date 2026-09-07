import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createSession, deleteSession, findSession, findUserById, type UserRow } from "@/lib/db";

/**
 * Session authentication.
 *
 * - Passwords: scrypt with a per-user random salt.
 * - Session tokens: 32 random bytes, stored only as a SHA-256 hash, so a
 *   database leak cannot be replayed as a login.
 * - Cookie: httpOnly, sameSite=lax, secure in production.
 */

const COOKIE = "unrot_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  createSession(userId, hashToken(token), expires.toISOString());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) deleteSession(hashToken(token));
  jar.delete(COOKIE);
}

export async function getCurrentUser(): Promise<UserRow | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = findSession(hashToken(token));
  if (!session) return null;
  return findUserById(session.user_id);
}

/** Throws a 401-shaped error for API routes that require a user. */
export async function requireUser(): Promise<UserRow> {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("unauthorized") as Error & { status: number };
    err.status = 401;
    throw err;
  }
  return user;
}
