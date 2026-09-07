import "server-only";
import { PROMPTS } from "./prompts";
import { AIError, aiEnabled, runPrompt } from "./provider";
import {
  aiPlanSchema,
  aiProfileSchema,
  aiResetSchema,
  aiReviewSchema,
} from "@/lib/validation/schemas";
import {
  generatePlan,
  generateProfile,
  generateReset,
  generateReview,
} from "@/lib/recommendations/engine";
import type {
  AssessmentAnswers,
  CompletionRecord,
  Profile,
  ResetSuggestion,
  SkipRecord,
  WeeklyPlan,
  WeeklyReview,
} from "@/types";

/**
 * Each function below returns a usable result no matter what the AI does.
 * The deterministic engine always runs first, so AI failure costs latency only.
 */

function logAIFallback(where: string, err: unknown) {
  const code = err instanceof AIError ? err.code : "unexpected";
  // "no_provider" is the documented keyless mode, not a fault worth logging.
  // Tests exercise this path deliberately, so stay quiet there too.
  if (code === "no_provider" || process.env.NODE_ENV === "test") return;
  console.warn(`[ai] ${where} fell back to deterministic engine (${code})`);
}

export async function buildProfile(answers: AssessmentAnswers): Promise<Profile> {
  const fallback = generateProfile(answers);
  if (!aiEnabled()) return fallback;
  try {
    const ai = await runPrompt(PROMPTS.profile, { answers }, aiProfileSchema, { maxTokens: 700 });
    return { ...ai };
  } catch (err) {
    logAIFallback("profile", err);
    return fallback;
  }
}

export async function buildPlan(
  answers: AssessmentAnswers,
  profile: Profile,
  signals: { completions?: CompletionRecord[]; skips?: SkipRecord[]; adjustments?: string[] } = {},
): Promise<WeeklyPlan> {
  const fallback = generatePlan(answers, signals);
  if (!aiEnabled()) return fallback;

  const kindCounts = (signals.completions ?? []).reduce<Record<string, number>>((acc, c) => {
    acc[c.kind] = (acc[c.kind] ?? 0) + 1;
    return acc;
  }, {});
  const skipCounts = (signals.skips ?? []).reduce<Record<string, number>>((acc, s) => {
    acc[s.kind] = (acc[s.kind] ?? 0) + 1;
    return acc;
  }, {});

  try {
    const ai = await runPrompt(
      PROMPTS.routine,
      {
        answers,
        profile,
        completedByKind: kindCounts,
        skippedByKind: skipCounts,
        requestedAdjustments: signals.adjustments ?? [],
      },
      aiPlanSchema,
      { maxTokens: 2600 },
    );

    const budget = (answers.freeTimeMinutes ?? 30) * 1.1;

    return {
      generatedAt: new Date().toISOString(),
      source: "ai",
      note: ai.note,
      days: ai.days.map((d, i) => {
        // Enforce the leisure guarantee regardless of what the model returned.
        let running = 0;
        const items = d.items
          .filter((it) => {
            if (it.optional) return true;
            running += it.minutes;
            return running <= budget;
          })
          .slice(0, 4)
          .map((it, j) => ({
            id: `ai-d${i}-${j}`, // ids are generated locally, never taken from the model
            title: it.title,
            kind: it.kind,
            minutes: it.minutes,
            detail: it.detail,
            rationale: it.rationale,
            difficulty: it.difficulty,
            optional: it.optional ?? false,
          }));
        return {
          day: i,
          label: d.label || `Day ${i + 1}`,
          items: items.length ? items : fallback.days[i].items,
        };
      }),
    };
  } catch (err) {
    logAIFallback("plan", err);
    return fallback;
  }
}

export async function buildReset(
  minutes: number,
  mood: string,
  answers: AssessmentAnswers,
  completions: CompletionRecord[] = [],
): Promise<ResetSuggestion> {
  const fallback = generateReset(minutes, mood, answers, { completions });
  if (!aiEnabled()) return fallback;
  try {
    const recent = completions.slice(-8).map((c) => ({ kind: c.kind, title: c.title }));
    const ai = await runPrompt(
      PROMPTS.reset,
      { minutes, mood, answers, recentlyCompleted: recent },
      aiResetSchema,
      { maxTokens: 700, temperature: 0.75 },
    );

    // Clamp step minutes so the total never exceeds what the user actually has.
    const total = ai.steps.reduce((n, s) => n + s.minutes, 0) || 1;
    const scale = total > minutes ? minutes / total : 1;
    const steps = ai.steps.map((s) => ({
      ...s,
      minutes: Math.max(1, Math.round(s.minutes * scale)),
    }));

    return { id: fallback.id, minutes, mood, title: ai.title, why: ai.why, steps, source: "ai" };
  } catch (err) {
    logAIFallback("reset", err);
    return fallback;
  }
}

export async function buildReview(
  answers: AssessmentAnswers,
  completions: CompletionRecord[],
  skips: SkipRecord[],
  knowledgeCompleted: string[],
): Promise<WeeklyReview> {
  const fallback = generateReview(answers, completions, skips, knowledgeCompleted);
  if (!aiEnabled()) return fallback;
  try {
    const ai = await runPrompt(
      PROMPTS.review,
      {
        answers,
        completedCount: fallback.completed,
        minutes: fallback.minutes,
        favoriteKinds: fallback.favoriteKinds,
        skippedKinds: fallback.skippedKinds,
        knowledgeCompleted: knowledgeCompleted.length,
      },
      aiReviewSchema,
      { maxTokens: 600 },
    );
    return {
      ...fallback,
      narrative: ai.narrative,
      emergingInterests: ai.emergingInterests.length ? ai.emergingInterests : fallback.emergingInterests,
      source: "ai",
    };
  } catch (err) {
    logAIFallback("review", err);
    return fallback;
  }
}

export { aiEnabled };
