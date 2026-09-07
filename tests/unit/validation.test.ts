import { describe, expect, it } from "vitest";
import {
  aiPlanSchema,
  aiProfileSchema,
  aiResetSchema,
  assessmentAnswersSchema,
  generatePlanRequestSchema,
  resetRequestSchema,
  signupSchema,
} from "@/lib/validation/schemas";

/**
 * AI output and client input are both untrusted. These tests lock in the
 * boundaries that stop malformed or hostile data reaching the rest of the app.
 */

describe("assessment input validation", () => {
  it("accepts a well-formed submission", () => {
    const r = assessmentAnswersSchema.safeParse({
      wants: ["Learning"], timeSinks: [], vulnerableMoments: [],
      lifeStage: "college", freeTimeMinutes: 30, preferredModes: ["Reading"],
      interests: ["Technology"], structure: "balanced", blockers: [], successCriteria: ["Better focus"],
    });
    expect(r.success).toBe(true);
  });

  it("rejects an out-of-range free time value", () => {
    expect(assessmentAnswersSchema.safeParse({ freeTimeMinutes: 99999 }).success).toBe(false);
    expect(assessmentAnswersSchema.safeParse({ freeTimeMinutes: -5 }).success).toBe(false);
  });

  it("rejects an unknown life stage", () => {
    expect(assessmentAnswersSchema.safeParse({ lifeStage: "wizard" }).success).toBe(false);
  });

  it("caps oversized arrays to prevent payload abuse", () => {
    const r = assessmentAnswersSchema.safeParse({ interests: Array(500).fill("Technology") });
    expect(r.success).toBe(false);
  });

  it("strips control characters from free text", () => {
    const r = assessmentAnswersSchema.parse({ wants: ["Foc\u0000us\u001f"] });
    expect(r.wants[0]).not.toMatch(/[\u0000-\u001f]/);
  });

  it("truncation guard rejects absurdly long entries", () => {
    expect(assessmentAnswersSchema.safeParse({ wants: ["x".repeat(5000)] }).success).toBe(false);
  });
});

describe("AI output validation", () => {
  it("accepts a valid profile", () => {
    expect(aiProfileSchema.safeParse({
      title: "The Curious Builder",
      summary: "You are curious.",
      strengths: ["Curious"], frictionPoints: ["Evenings"], priorities: ["Learning"],
      strategy: "Keep a small project alive.",
    }).success).toBe(true);
  });

  it("rejects a profile with missing required fields", () => {
    expect(aiProfileSchema.safeParse({ title: "X" }).success).toBe(false);
  });

  it("rejects a profile with an empty strengths array", () => {
    expect(aiProfileSchema.safeParse({
      title: "X", summary: "Y", strengths: [], frictionPoints: ["a"], priorities: ["b"], strategy: "c",
    }).success).toBe(false);
  });

  it("requires exactly seven days in a plan", () => {
    const day = { label: "Day 1", items: [{ title: "T", kind: "learn", minutes: 10, detail: "d", rationale: "r", difficulty: "easy" }] };
    expect(aiPlanSchema.safeParse({ note: "n", days: Array(7).fill(day) }).success).toBe(true);
    expect(aiPlanSchema.safeParse({ note: "n", days: Array(3).fill(day) }).success).toBe(false);
  });

  it("rejects an invented activity kind from the model", () => {
    const day = { label: "Day 1", items: [{ title: "T", kind: "doomscroll", minutes: 10, detail: "d", rationale: "r", difficulty: "easy" }] };
    expect(aiPlanSchema.safeParse({ note: "n", days: Array(7).fill(day) }).success).toBe(false);
  });

  it("rejects an implausible activity duration", () => {
    const day = { label: "Day 1", items: [{ title: "T", kind: "learn", minutes: 100000, detail: "d", rationale: "r", difficulty: "easy" }] };
    expect(aiPlanSchema.safeParse({ note: "n", days: Array(7).fill(day) }).success).toBe(false);
  });

  it("bounds the number of reset steps", () => {
    const step = { minutes: 5, kind: "learn", text: "do a thing" };
    expect(aiResetSchema.safeParse({ title: "T", why: "because", steps: [step] }).success).toBe(true);
    expect(aiResetSchema.safeParse({ title: "T", why: "because", steps: Array(50).fill(step) }).success).toBe(false);
  });
});

describe("API request validation", () => {
  it("rejects a reset request with an arbitrary duration", () => {
    const base = { mood: "Learn", answers: {}, completions: [] };
    expect(resetRequestSchema.safeParse({ ...base, minutes: 20 }).success).toBe(true);
    expect(resetRequestSchema.safeParse({ ...base, minutes: 17 }).success).toBe(false);
  });

  it("rejects an unknown mood", () => {
    expect(resetRequestSchema.safeParse({ minutes: 10, mood: "Doomscroll", answers: {} }).success).toBe(false);
  });

  it("bounds completion history on plan requests", () => {
    const completion = {
      id: "a", itemId: "b", kind: "learn", title: "t", minutes: 5,
      completedAt: new Date().toISOString(), origin: "plan",
    };
    expect(generatePlanRequestSchema.safeParse({ answers: {}, completions: Array(1000).fill(completion) }).success).toBe(false);
  });

  it("enforces a minimum password length", () => {
    expect(signupSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ email: "a@b.co", password: "long-enough-password" }).success).toBe(true);
  });

  it("rejects a malformed email", () => {
    expect(signupSchema.safeParse({ email: "not-an-email", password: "long-enough-password" }).success).toBe(false);
  });
});
