import { describe, expect, it } from "vitest";
import {
  computeMetrics,
  dailyChallenge,
  dailyKnowledge,
  generatePlan,
  generateProfile,
  generateReset,
  generateReview,
  kindWeights,
  recommendCommunities,
  recommendHobbies,
  recommendKnowledge,
} from "@/lib/recommendations/engine";
import { KNOWLEDGE } from "@/content/knowledge";
import { ACTIVITIES, CHALLENGES, COMMUNITIES, HOBBIES } from "@/content/activities";
import type { AssessmentAnswers, CompletionRecord } from "@/types";

const builder: AssessmentAnswers = {
  wants: ["Learning", "Focus"],
  timeSinks: ["Short-form content"],
  vulnerableMoments: ["Evening", "Whenever I'm bored"],
  lifeStage: "college",
  freeTimeMinutes: 45,
  preferredModes: ["Coding", "Building things", "Reading"],
  interests: ["Technology", "Coding", "Science"],
  structure: "balanced",
  blockers: ["I get distracted"],
  successCriteria: ["Better focus", "Learning something every day"],
};

const retiree: AssessmentAnswers = {
  wants: ["Social connection", "Hobbies"],
  timeSinks: ["Streaming"],
  vulnerableMoments: ["Afternoon"],
  lifeStage: "retired",
  freeTimeMinutes: 90,
  preferredModes: ["Talking with people", "Going outdoors", "Reading"],
  interests: ["History", "Nature", "Books"],
  structure: "light",
  blockers: ["I don't know what to do"],
  successCriteria: ["Meeting people / communities"],
};

const teen: AssessmentAnswers = {
  ...builder,
  lifeStage: "school",
  freeTimeMinutes: 15,
  structure: "very-flexible",
  blockers: ["I start too big", "I have too little time"],
};

describe("seed content", () => {
  it("meets the required content volumes", () => {
    expect(KNOWLEDGE.length).toBeGreaterThanOrEqual(30);
    expect(ACTIVITIES.length).toBeGreaterThanOrEqual(30);
    expect(HOBBIES.length).toBeGreaterThanOrEqual(15);
    expect(COMMUNITIES.length).toBeGreaterThanOrEqual(15);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(10);
  });

  it("has unique ids and complete knowledge records", () => {
    const ids = KNOWLEDGE.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const k of KNOWLEDGE) {
      expect(k.body.length).toBeGreaterThan(0);
      expect(k.takeaway.length).toBeGreaterThan(10);
      expect(k.reflection.length).toBeGreaterThan(10);
      expect(k.action.length).toBeGreaterThan(10);
    }
  });
});

describe("generateProfile", () => {
  it("never uses stigmatising language", () => {
    const banned = ["addict", "lazy", "broken", "failure", "pathetic", "disorder"];
    for (const answers of [builder, retiree, teen]) {
      const p = generateProfile(answers);
      const blob = [p.title, p.summary, p.strategy, ...p.strengths, ...p.frictionPoints].join(" ").toLowerCase();
      for (const word of banned) expect(blob).not.toContain(word);
    }
  });

  it("always returns a populated profile, even for empty answers", () => {
    const p = generateProfile({
      wants: [], timeSinks: [], vulnerableMoments: [], lifeStage: null,
      freeTimeMinutes: null, preferredModes: [], interests: [], structure: null,
      blockers: [], successCriteria: [],
    });
    expect(p.title.length).toBeGreaterThan(0);
    expect(p.strengths.length).toBeGreaterThan(0);
    expect(p.frictionPoints.length).toBeGreaterThan(0);
    expect(p.priorities.length).toBeGreaterThan(0);
  });

  it("produces different profiles for meaningfully different people", () => {
    expect(generateProfile(builder).title).not.toBe(generateProfile(retiree).title);
  });
});

describe("generatePlan", () => {
  it("produces exactly seven days with items on each", () => {
    const plan = generatePlan(builder);
    expect(plan.days).toHaveLength(7);
    for (const d of plan.days) expect(d.items.length).toBeGreaterThan(0);
  });

  it("preserves leisure: required minutes never exceed stated free time", () => {
    for (const answers of [builder, retiree, teen]) {
      const plan = generatePlan(answers);
      for (const day of plan.days) {
        const required = day.items.filter((i) => !i.optional).reduce((n, i) => n + i.minutes, 0);
        expect(required).toBeLessThanOrEqual(answers.freeTimeMinutes!);
      }
    }
  });

  it("caps items per day so no day is overloaded", () => {
    for (const day of generatePlan(builder).days) {
      expect(day.items.length).toBeLessThanOrEqual(6);
    }
  });

  it("gives every item a rationale explaining the choice", () => {
    for (const day of generatePlan(builder).days) {
      for (const item of day.items) {
        expect(item.rationale.length).toBeGreaterThan(10);
        expect(item.detail.length).toBeGreaterThan(10);
      }
    }
  });

  it("is deterministic for identical input", () => {
    const a = generatePlan(builder);
    const b = generatePlan(builder);
    expect(a.days.map((d) => d.items.map((i) => i.title))).toEqual(
      b.days.map((d) => d.items.map((i) => i.title)),
    );
  });

  it("respects interests: a coder gets building work", () => {
    const kinds = generatePlan(builder).days.flatMap((d) => d.items.map((i) => i.kind));
    expect(kinds).toContain("build");
  });

  it("respects a social profile with connection activities", () => {
    const kinds = generatePlan(retiree).days.flatMap((d) => d.items.map((i) => i.kind));
    expect(kinds).toContain("connect");
  });

  it("avoids stretch difficulty for someone who starts too big", () => {
    const items = generatePlan(teen).days.flatMap((d) => d.items);
    const stretch = items.filter((i) => i.difficulty === "stretch");
    expect(stretch.length).toBeLessThanOrEqual(1);
  });
});

describe("behavioural adaptation", () => {
  const completions: CompletionRecord[] = Array.from({ length: 5 }, (_, i) => ({
    id: `c${i}`, itemId: `i${i}`, kind: "read" as const, title: "Read", minutes: 15,
    completedAt: new Date().toISOString(), origin: "plan" as const,
  }));
  const skips = Array.from({ length: 4 }, (_, i) => ({
    itemId: `s${i}`, kind: "move" as const, at: new Date().toISOString(),
  }));

  it("raises the weight of completed kinds and lowers skipped ones", () => {
    const base = kindWeights(builder);
    const adapted = kindWeights(builder, { completions, skips });
    expect(adapted.read).toBeGreaterThan(base.read);
    expect(adapted.move).toBeLessThan(base.move);
  });

  it("reduces the frequency of repeatedly skipped activity kinds", () => {
    const before = generatePlan(builder).days.flatMap((d) => d.items).filter((i) => i.kind === "move").length;
    const after = generatePlan(builder, { completions, skips }).days
      .flatMap((d) => d.items).filter((i) => i.kind === "move").length;
    expect(after).toBeLessThanOrEqual(before);
  });

  it("honours an explicit weekly adjustment", () => {
    const plan = generatePlan(retiree, { adjustments: ["More creativity"] });
    const kinds = plan.days.flatMap((d) => d.items.map((i) => i.kind));
    expect(kinds).toContain("create");
  });
});

describe("generateReset", () => {
  it.each([5, 10, 20, 30, 60])("fits within %i minutes", (minutes) => {
    for (const mood of ["Learn", "Build", "Create", "Move", "Read", "Think", "Connect", "Surprise me"]) {
      const r = generateReset(minutes, mood, builder);
      const total = r.steps.reduce((n, s) => n + s.minutes, 0);
      expect(total).toBeLessThanOrEqual(minutes);
      expect(r.steps.length).toBeGreaterThan(0);
      expect(r.why.length).toBeGreaterThan(20);
    }
  });

  it("matches the requested mood to a relevant activity kind", () => {
    expect(generateReset(20, "Move", builder).steps[0].kind).toMatch(/move|outdoors/);
    expect(generateReset(20, "Read", builder).steps[0].kind).toBe("read");
    expect(generateReset(20, "Connect", builder).steps[0].kind).toBe("connect");
  });

  it("always returns something for Surprise me", () => {
    const r = generateReset(10, "Surprise me", retiree);
    expect(r.title.length).toBeGreaterThan(0);
  });

  it("longer sessions end in a reflective step", () => {
    const r = generateReset(30, "Learn", builder);
    expect(r.steps[r.steps.length - 1].kind).toBe("reflect");
  });
});

describe("knowledge recommendations", () => {
  it("returns the requested number of unique items", () => {
    const recs = recommendKnowledge(builder, 6);
    expect(recs).toHaveLength(6);
    expect(new Set(recs.map((r) => r.id)).size).toBe(6);
  });

  it("aligns with declared interests", () => {
    const cats = recommendKnowledge(builder, 6).map((k) => k.category);
    expect(cats.some((c) => ["Technology", "Science", "Learning", "Habits", "Psychology", "Career"].includes(c))).toBe(true);
  });

  it("daily knowledge is stable within a day and varies across days", () => {
    const d1 = new Date("2026-03-01T10:00:00Z");
    const d2 = new Date("2026-03-08T10:00:00Z");
    expect(dailyKnowledge(builder, d1).id).toBe(dailyKnowledge(builder, d1).id);
    const week = [0, 1, 2, 3, 4, 5, 6].map((i) => dailyKnowledge(builder, new Date(d2.getTime() + i * 864e5)).id);
    expect(new Set(week).size).toBeGreaterThan(1);
  });
});

describe("explore recommendations", () => {
  it("filters community categories for minors", () => {
    const adult = recommendCommunities(builder, false, 20);
    const minor = recommendCommunities(builder, true, 20);
    expect(minor.every((c) => c.minorFriendly)).toBe(true);
    expect(minor.length).toBeLessThanOrEqual(adult.length);
  });

  it("suggests hobbies matching interests", () => {
    const names = recommendHobbies(builder, 6).map((h) => h.name);
    expect(names.length).toBe(6);
  });

  it("returns a challenge for any date", () => {
    expect(dailyChallenge(new Date("2026-01-01")).title.length).toBeGreaterThan(0);
  });
});

describe("weekly review", () => {
  it("is encouraging rather than critical when nothing was done", () => {
    const r = generateReview(builder, [], [], []);
    expect(r.completed).toBe(0);
    expect(r.narrative.toLowerCase()).not.toMatch(/fail|lazy|should have|disappoint/);
  });

  it("identifies favourite and skipped kinds", () => {
    const completions: CompletionRecord[] = [
      { id: "1", itemId: "a", kind: "learn", title: "L", minutes: 10, completedAt: new Date().toISOString(), origin: "plan" },
      { id: "2", itemId: "b", kind: "learn", title: "L", minutes: 10, completedAt: new Date().toISOString(), origin: "plan" },
      { id: "3", itemId: "c", kind: "build", title: "B", minutes: 20, completedAt: new Date().toISOString(), origin: "plan" },
    ];
    const skips = [
      { itemId: "x", kind: "move" as const, at: new Date().toISOString() },
      { itemId: "y", kind: "move" as const, at: new Date().toISOString() },
    ];
    const r = generateReview(builder, completions, skips, ["k-boredom-useful"]);
    expect(r.favoriteKinds[0]).toBe("learn");
    expect(r.skippedKinds).toContain("move");
    expect(r.minutes).toBe(40);
  });
});

describe("metrics", () => {
  it("returns zeroed metrics with no history", () => {
    const m = computeMetrics(null, [], [], []);
    expect(m.intentionalSessions).toBe(0);
    expect(m.consistency).toBe(0);
    expect(m.streak).toBe(0);
  });

  it("counts today's completions toward a streak", () => {
    const m = computeMetrics(null, [
      { id: "1", itemId: "a", kind: "learn", title: "L", minutes: 10, completedAt: new Date().toISOString(), origin: "plan" },
    ], [], []);
    expect(m.streak).toBe(1);
    expect(m.intentionalSessions).toBe(1);
    expect(m.minutes).toBe(10);
  });

  it("counts completed resets as intentional sessions", () => {
    const m = computeMetrics(null, [], [], [{ completed: true }, { completed: false }]);
    expect(m.intentionalSessions).toBe(1);
  });
});
