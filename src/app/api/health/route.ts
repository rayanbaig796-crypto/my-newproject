import { NextResponse } from "next/server";
import { aiEnabled, getProvider } from "@/lib/ai/provider";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

/** Operational status. Never reveals key material — only whether one is configured. */
export async function GET() {
  let db = false;
  try {
    getDb().prepare("SELECT 1").get();
    db = true;
  } catch {
    db = false;
  }
  return NextResponse.json({
    ok: true,
    db,
    ai: {
      configured: aiEnabled(),
      provider: getProvider()?.name ?? null,
      model: getProvider()?.model ?? null,
    },
    fallback: "deterministic engine always available",
  });
}
