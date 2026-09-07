import { NextResponse } from "next/server";
import { apiError, guard, parseBody } from "@/lib/api";
import { generatePlanRequestSchema } from "@/lib/validation/schemas";
import { buildPlan, buildProfile } from "@/lib/ai/service";
import { aiEnabled } from "@/lib/ai/provider";
import { generatePlan, generateProfile } from "@/lib/recommendations/engine";

export const runtime = "nodejs";

/** Generates (or regenerates) a profile + 7-day plan. Works with or without AI. */
export async function POST(req: Request) {
  const limited = guard(req, "plan", 12, 60_000);
  if (limited) return limited;

  const parsed = await parseBody(req, generatePlanRequestSchema);
  if (!parsed.ok) return parsed.response;

  const { answers, completions, skips, adjustments } = parsed.data;

  if (!answers.wants.length && !answers.interests.length && !answers.freeTimeMinutes) {
    return apiError(422, "assessment_incomplete");
  }

  try {
    const profile = await buildProfile(answers);
    const plan = await buildPlan(answers, profile, { completions, skips, adjustments });
    return NextResponse.json({ ok: true, profile, plan, aiEnabled: aiEnabled() });
  } catch (err) {
    // Last-resort safety net: the deterministic engine cannot fail on valid input.
    console.error("[api/plan] unexpected error, using deterministic engine", err);
    const profile = generateProfile(answers);
    const plan = generatePlan(answers, { completions, skips, adjustments });
    return NextResponse.json({ ok: true, profile, plan, aiEnabled: false, degraded: true });
  }
}
