import { NextResponse } from "next/server";
import { guard, parseBody } from "@/lib/api";
import { resetRequestSchema } from "@/lib/validation/schemas";
import { buildReset } from "@/lib/ai/service";
import { generateReset } from "@/lib/recommendations/engine";
import { aiEnabled } from "@/lib/ai/provider";

export const runtime = "nodejs";

/** The signature interaction: an alternative to opening a feed, right now. */
export async function POST(req: Request) {
  const limited = guard(req, "reset", 30, 60_000);
  if (limited) return limited;

  const parsed = await parseBody(req, resetRequestSchema);
  if (!parsed.ok) return parsed.response;

  const { minutes, mood, answers, completions } = parsed.data;

  try {
    const suggestion = await buildReset(minutes, mood, answers, completions);
    return NextResponse.json({ ok: true, suggestion, aiEnabled: aiEnabled() });
  } catch (err) {
    console.error("[api/reset] unexpected error, using deterministic engine", err);
    return NextResponse.json({
      ok: true,
      suggestion: generateReset(minutes, mood, answers, { completions }),
      aiEnabled: false,
      degraded: true,
    });
  }
}
