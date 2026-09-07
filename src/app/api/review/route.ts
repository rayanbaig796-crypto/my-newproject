import { NextResponse } from "next/server";
import { guard, parseBody } from "@/lib/api";
import { reviewRequestSchema } from "@/lib/validation/schemas";
import { buildReview } from "@/lib/ai/service";
import { generateReview } from "@/lib/recommendations/engine";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = guard(req, "review", 10, 60_000);
  if (limited) return limited;

  const parsed = await parseBody(req, reviewRequestSchema);
  if (!parsed.ok) return parsed.response;

  const { answers, completions, skips, knowledgeCompleted } = parsed.data;

  try {
    const review = await buildReview(answers, completions, skips, knowledgeCompleted);
    return NextResponse.json({ ok: true, review });
  } catch (err) {
    console.error("[api/review] unexpected error, using deterministic engine", err);
    return NextResponse.json({
      ok: true,
      review: generateReview(answers, completions, skips, knowledgeCompleted),
      degraded: true,
    });
  }
}
