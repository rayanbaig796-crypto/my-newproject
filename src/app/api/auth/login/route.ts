import { NextResponse } from "next/server";
import { apiError, guard, parseBody } from "@/lib/api";
import { loginSchema } from "@/lib/validation/schemas";
import { findUserByEmail } from "@/lib/db";
import { startSession, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = guard(req, "login", 10, 300_000);
  if (limited) return limited;

  const parsed = await parseBody(req, loginSchema);
  if (!parsed.ok) return parsed.response;

  const user = findUserByEmail(parsed.data.email);
  // Identical response for unknown email and wrong password.
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return apiError(401, "invalid_credentials");
  }

  await startSession(user.id);
  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, displayName: user.display_name },
  });
}
