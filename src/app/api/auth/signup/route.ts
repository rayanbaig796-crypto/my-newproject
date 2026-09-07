import { NextResponse } from "next/server";
import { apiError, guard, parseBody } from "@/lib/api";
import { signupSchema } from "@/lib/validation/schemas";
import { createUser, findUserByEmail, recordEvent } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = guard(req, "signup", 8, 300_000);
  if (limited) return limited;

  const parsed = await parseBody(req, signupSchema);
  if (!parsed.ok) return parsed.response;

  const { email, password, displayName } = parsed.data;

  if (findUserByEmail(email)) {
    // Same shape as success-path errors; no account enumeration detail beyond this.
    return apiError(409, "email_in_use");
  }

  const user = createUser(email, hashPassword(password), displayName);
  await startSession(user.id);
  recordEvent("account_created", user.id);

  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, displayName: user.display_name },
  });
}
