import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSubscription } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, user: null });
  const sub = getSubscription(user.id);
  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, displayName: user.display_name, plan: sub?.plan ?? "free" },
  });
}
