import { NextResponse } from "next/server";
import { guard, parseBody } from "@/lib/api";
import { analyticsEventSchema } from "@/lib/validation/schemas";
import { getCurrentUser } from "@/lib/auth";
import { recordEvent } from "@/lib/db";

export const runtime = "nodejs";

/** Privacy-conscious event sink: bounded names, no free text, no IP stored. */
export async function POST(req: Request) {
  const limited = guard(req, "analytics", 120, 60_000);
  if (limited) return limited;

  const parsed = await parseBody(req, analyticsEventSchema);
  if (!parsed.ok) return NextResponse.json({ ok: true }); // never break the client

  try {
    const user = await getCurrentUser();
    recordEvent(parsed.data.name, user?.id ?? null, parsed.data.props);
  } catch {
    /* analytics is best-effort by design */
  }
  return NextResponse.json({ ok: true });
}
