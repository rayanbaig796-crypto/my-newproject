import { z } from "zod";

export const activityKindSchema = z.enum([
  "learn", "build", "create", "move", "read", "reflect", "connect", "outdoors", "focus",
]);

export const difficultySchema = z.enum(["easy", "moderate", "stretch"]);

/** Free text coming from a user is sanitised before it ever reaches a prompt. */
export const safeText = (max: number) =>
  z.string().trim().max(max).transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, " "));

export const assessmentAnswersSchema = z.object({
  wants: z.array(safeText(60)).max(12).default([]),
  timeSinks: z.array(safeText(60)).max(12).default([]),
  vulnerableMoments: z.array(safeText(60)).max(10).default([]),
  lifeStage: z.enum(["school", "college", "work", "flexible", "retired", "mixed"]).nullable().default(null),
  freeTimeMinutes: z.number().int().min(5).max(240).nullable().default(null),
  preferredModes: z.array(safeText(60)).max(20).default([]),
  interests: z.array(safeText(40)).max(25).default([]),
  structure: z.enum(["very-flexible", "light", "balanced", "structured"]).nullable().default(null),
  blockers: z.array(safeText(60)).max(12).default([]),
  successCriteria: z.array(safeText(60)).max(12).default([]),
});

export const completionRecordSchema = z.object({
  id: z.string().max(80),
  itemId: z.string().max(80),
  kind: activityKindSchema,
  title: safeText(140),
  minutes: z.number().int().min(0).max(600),
  completedAt: z.string().max(40),
  origin: z.enum(["plan", "reset", "knowledge"]),
});

export const skipRecordSchema = z.object({
  itemId: z.string().max(80),
  kind: activityKindSchema,
  at: z.string().max(40),
});

/* ------------------------- AI output schemas -------------------------
 * AI output is untrusted input. Every field is bounded and re-validated,
 * and no AI-provided identifier is ever used as a database key.
 * -------------------------------------------------------------------- */

export const aiProfileSchema = z.object({
  title: safeText(60),
  summary: safeText(400),
  strengths: z.array(safeText(80)).min(1).max(5),
  frictionPoints: z.array(safeText(80)).min(1).max(5),
  priorities: z.array(safeText(60)).min(1).max(5),
  strategy: safeText(300),
});

export const aiPlanItemSchema = z.object({
  title: safeText(90),
  kind: activityKindSchema,
  minutes: z.number().int().min(3).max(120),
  detail: safeText(280),
  rationale: safeText(240),
  difficulty: difficultySchema,
  optional: z.boolean().optional(),
});

export const aiPlanSchema = z.object({
  note: safeText(240),
  days: z.array(z.object({
    label: safeText(24),
    items: z.array(aiPlanItemSchema).min(1).max(5),
  })).length(7),
});

export const aiResetSchema = z.object({
  title: safeText(90),
  why: safeText(300),
  steps: z.array(z.object({
    minutes: z.number().int().min(1).max(120),
    kind: activityKindSchema,
    text: safeText(240),
  })).min(1).max(4),
});

export const aiReviewSchema = z.object({
  narrative: safeText(500),
  emergingInterests: z.array(safeText(40)).max(5).default([]),
});

/* --------------------------- API payloads --------------------------- */

export const generatePlanRequestSchema = z.object({
  answers: assessmentAnswersSchema,
  completions: z.array(completionRecordSchema).max(300).default([]),
  skips: z.array(skipRecordSchema).max(300).default([]),
  adjustments: z.array(safeText(40)).max(10).default([]),
});

export const resetRequestSchema = z.object({
  minutes: z.union([z.literal(5), z.literal(10), z.literal(20), z.literal(30), z.literal(60)]),
  mood: z.enum(["Learn", "Build", "Create", "Move", "Read", "Think", "Connect", "Surprise me"]),
  answers: assessmentAnswersSchema,
  completions: z.array(completionRecordSchema).max(100).default([]),
});

export const reviewRequestSchema = z.object({
  answers: assessmentAnswersSchema,
  completions: z.array(completionRecordSchema).max(300).default([]),
  skips: z.array(skipRecordSchema).max(300).default([]),
  knowledgeCompleted: z.array(z.string().max(80)).max(300).default([]),
});

export const analyticsEventSchema = z.object({
  name: z.enum([
    "assessment_started", "assessment_completed", "plan_generated",
    "activity_started", "activity_completed", "reset_started", "reset_completed",
    "knowledge_opened", "knowledge_completed", "weekly_review_completed", "account_created",
  ]),
  props: z.record(z.string(), z.union([z.string().max(120), z.number(), z.boolean()])).optional(),
});

export const signupSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(10).max(200),
  displayName: safeText(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});

export const stateSyncSchema = z.object({
  answers: assessmentAnswersSchema,
  assessmentCompletedAt: z.string().max(40).nullable().default(null),
  profile: aiProfileSchema.nullable().default(null),
  plan: z.unknown().nullable().default(null),
  completions: z.array(completionRecordSchema).max(500).default([]),
  skips: z.array(skipRecordSchema).max(500).default([]),
  savedKnowledge: z.array(z.string().max(80)).max(500).default([]),
  knowledgeCompleted: z.array(z.string().max(80)).max(500).default([]),
  resetSessions: z.array(z.object({
    at: z.string().max(40),
    minutes: z.number().int().min(0).max(600),
    mood: safeText(30),
    completed: z.boolean(),
  })).max(500).default([]),
  reviews: z.array(z.object({
    weekOf: z.string().max(20),
    completed: z.number().int().min(0).max(10000),
    minutes: z.number().int().min(0).max(100000),
    knowledge: z.number().int().min(0).max(10000),
    narrative: safeText(1200),
    adjustment: safeText(60).optional(),
    favoriteKinds: z.array(safeText(24)).max(12).default([]),
    skippedKinds: z.array(safeText(24)).max(12).default([]),
    emergingInterests: z.array(safeText(40)).max(20).default([]),
    source: z.enum(["ai", "deterministic"]).default("deterministic"),
  })).max(200).default([]),
  adjustments: z.array(safeText(40)).max(50).default([]),
});
