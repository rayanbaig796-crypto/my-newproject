import { NextResponse } from "next/server";
import { apiError, guard, parseBody } from "@/lib/api";
import { stateSyncSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth";
import { loadUserState, saveUserState } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Per-user plan storage.
 * Authorization is derived from the session cookie only — a client can never
 * name the user whose state it reads or writes.
 */

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError(401, "unauthorized");
  return NextResponse.json({ ok: true, state: loadUserState(user.id) });
}

export async function POST(req: Request) {
  const limited = guard(req, "state", 60, 60_000);
  if (limited) return limited;

  const user = await getCurrentUser();
  if (!user) return apiError(401, "unauthorized");

  const parsed = await parseBody(req, stateSyncSchema);
  if (!parsed.ok) return parsed.response;

  saveUserState(user.id, parsed.data);
  return NextResponse.json({ ok: true });
}
