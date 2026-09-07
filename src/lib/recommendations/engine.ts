import { ACTIVITIES, CHALLENGES, COMMUNITIES, HOBBIES, type ActivitySeed } from "@/content/activities";
import { KNOWLEDGE } from "@/content/knowledge";
import type {
  ActivityKind,
  AssessmentAnswers,
  CompletionRecord,
  PlanDay,
  PlanItem,
  Profile,
  ResetSuggestion,
  SkipRecord,
  WeeklyPlan,
  WeeklyReview,
} from "@/types";

/* ------------------------------------------------------------------ *
 * Deterministic engine.
 * Everything the product promises must work with zero AI availability.
 * The AI layer only *enhances* the output of these functions.
 * ------------------------------------------------------------------ */

const DAY_LABELS = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];

/** Minutes held back on every day for the closing reflection item. */
const REFLECT_MINUTES = 5;

/** Small deterministic hash so the same answers always give the same plan. */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededPick<T>(items: T[], seed: number): T {
  return items[seed % items.length];
}

const WANT_TO_KIND: Record<string, ActivityKind[]> = {
  Focus: ["focus"],
  Learning: ["learn"],
  Creativity: ["create"],
  Reading: ["read"],
  "Fitness / movement": ["move"],
  Hobbies: ["create", "build"],
  "Social connection": ["connect"],
  "Career / skills": ["build", "focus"],
  "Better routines": ["reflect", "focus"],
  "More meaningful free time": ["outdoors", "read", "create"],
};

const MODE_TO_KIND: Record<string, ActivityKind[]> = {
  Reading: ["read"],
  "Watching educational content": ["learn"],
  Listening: ["learn"],
  "Building things": ["build"],
  Coding: ["build"],
  Writing: ["create"],
  "Drawing/design": ["create"],
  "Exercise/movement": ["move"],
  "Talking with people": ["connect"],
  "Learning practical skills": ["build", "learn"],
  "Going outdoors": ["outdoors", "move"],
  "Puzzles/mental challenges": ["learn", "focus"],
  "Volunteering/community": ["connect"],
  "Exploring new topics": ["learn"],
};

export interface EngineSignals {
  completions?: CompletionRecord[];
  skips?: SkipRecord[];
  adjustments?: string[];
}

/** Preference weight per activity kind, learned from behaviour. */
export function kindWeights(
  answers: AssessmentAnswers,
  signals: EngineSignals = {},
): Record<ActivityKind, number> {
  const w: Record<ActivityKind, number> = {
    learn: 1, build: 1, create: 1, move: 1, read: 1,
    reflect: 1, connect: 1, outdoors: 1, focus: 1,
  };

  for (const want of answers.wants) {
    for (const k of WANT_TO_KIND[want] ?? []) w[k] += 2.2;
  }
  for (const mode of answers.preferredModes) {
    for (const k of MODE_TO_KIND[mode] ?? []) w[k] += 1.6;
  }
  if (answers.successCriteria.includes("Better focus")) w.focus += 1.2;
  if (answers.successCriteria.includes("Learning something every day")) w.learn += 1.2;
  if (answers.successCriteria.includes("Becoming more creative")) w.create += 1.2;
  if (answers.successCriteria.includes("Meeting people / communities")) w.connect += 1.4;
  if (answers.successCriteria.includes("Discovering hobbies")) { w.create += 0.8; w.build += 0.8; }

  // Reflection is always present but never dominant.
  w.reflect += 0.4;

  // Behavioural adaptation: reward what gets done, quietly reduce what gets skipped.
  for (const c of signals.completions ?? []) w[c.kind] = (w[c.kind] ?? 1) + 0.55;
  for (const s of signals.skips ?? []) w[s.kind] = Math.max(0.15, (w[s.kind] ?? 1) - 0.75);

  for (const adj of signals.adjustments ?? []) {
    if (adj === "More learning") w.learn += 2;
    if (adj === "More creativity") w.create += 2;
    if (adj === "More movement") w.move += 2;
    if (adj === "More social activities") w.connect += 2;
  }

  return w;
}

function scoreActivity(
  a: ActivitySeed,
  answers: AssessmentAnswers,
  weights: Record<ActivityKind, number>,
): number {
  let score = weights[a.kind] * 3;
  if (a.interests) {
    const hits = a.interests.filter((i) => answers.interests.includes(i)).length;
    score += hits * 2.4;
  }
  if (a.modes) {
    const hits = a.modes.filter((m) => answers.preferredModes.includes(m)).length;
    score += hits * 1.5;
  }
  if (a.stages && answers.lifeStage && a.stages.includes(answers.lifeStage)) score += 1.5;

  // Respect stated blockers.
  if (answers.blockers.includes("I start too big") && a.difficulty === "stretch") score -= 2.2;
  if (answers.blockers.includes("I have too little time") && a.minMinutes > 20) score -= 1.8;
  if (answers.blockers.includes("I get bored") && a.difficulty === "easy") score -= 0.4;
  if (answers.blockers.includes("I don't know what to do")) score += 0.3;

  return score;
}

function fitMinutes(a: ActivitySeed, budget: number): number {
  const m = Math.min(a.maxMinutes, Math.max(a.minMinutes, Math.round(budget)));
  return Math.max(3, Math.min(m, budget));
}

function rationaleFor(a: ActivitySeed, answers: AssessmentAnswers): string {
  const interest = a.interests?.find((i) => answers.interests.includes(i));
  const mode = a.modes?.find((m) => answers.preferredModes.includes(m));
  const want = answers.wants.find((wt) => (WANT_TO_KIND[wt] ?? []).includes(a.kind));

  if (interest && want) return `You picked ${interest.toLowerCase()} as an interest and asked for more ${want.toLowerCase()}.`;
  if (interest) return `Chosen because ${interest.toLowerCase()} is one of your interests.`;
  if (mode) return `You said you like ${mode.toLowerCase()}, so this uses that.`;
  if (want) return `This serves the "${want.toLowerCase()}" you asked for.`;
  if (answers.vulnerableMoments.includes("Whenever I'm bored")) return "A defined thing to reach for when boredom shows up.";
  return "A short, finishable action that fits the time you said you had.";
}

/** How many items and what total budget a day should carry. */
function dayShape(answers: AssessmentAnswers, dayIndex: number) {
  const free = answers.freeTimeMinutes ?? 30;
  const structure = answers.structure ?? "balanced";
  const structureFactor =
    structure === "very-flexible" ? 0.55 :
    structure === "light" ? 0.7 :
    structure === "balanced" ? 0.85 : 1;

  // Never fill the whole window. Leisure is preserved on purpose, and the
  // stated free time is a hard ceiling that the weekend lift cannot breach.
  let budget = Math.round(free * structureFactor);
  const isWeekendish = dayIndex === 5 || dayIndex === 6;
  if (isWeekendish) budget = Math.round(budget * 1.15);
  // Reserve room for the closing reflection item so the day total still fits.
  budget = Math.min(budget, free - REFLECT_MINUTES);

  const maxItems =
    structure === "very-flexible" ? 2 :
    structure === "light" ? 3 :
    structure === "balanced" ? 3 : 4;

  // Very small free-time budgets still get one short, real activity.
  return { budget: Math.max(5, budget), maxItems };
}

export function generatePlan(
  answers: AssessmentAnswers,
  signals: EngineSignals = {},
): WeeklyPlan {
  const weights = kindWeights(answers, signals);
  const seed = hashString(JSON.stringify(answers) + (signals.adjustments ?? []).join(","));

  const ranked = [...ACTIVITIES]
    .map((a) => ({ a, s: scoreActivity(a, answers, weights) }))
    .sort((x, y) => y.s - x.s);

  const days: PlanDay[] = [];
  const usedRecently: string[] = [];

  for (let d = 0; d < 7; d++) {
    const { budget, maxItems } = dayShape(answers, d);
    const items: PlanItem[] = [];
    let remaining = budget;
    const kindsToday = new Set<ActivityKind>();

    for (const { a } of ranked) {
      if (items.length >= maxItems) break;
      if (usedRecently.includes(a.id)) continue;
      if (kindsToday.has(a.kind) && items.length > 0) continue;
      if (a.minMinutes > remaining && items.length > 0) continue;

      const minutes = fitMinutes(a, Math.min(remaining, Math.max(a.minMinutes, Math.round(budget / Math.max(1, maxItems - items.length)))));
      if (minutes < a.minMinutes && items.length > 0) continue;

      items.push({
        id: `${a.id}-d${d}`,
        title: a.title,
        kind: a.kind,
        minutes,
        detail: a.detail,
        rationale: rationaleFor(a, answers),
        difficulty: a.difficulty,
      });
      kindsToday.add(a.kind);
      usedRecently.push(a.id);
      remaining -= minutes;
    }

    // Keep variety: forget older choices so the week does not run dry.
    while (usedRecently.length > 12) usedRecently.shift();

    // Every day ends with a small reflective or optional item, inside budget.
    if (items.length && d % 2 === 0 && remaining + REFLECT_MINUTES >= REFLECT_MINUTES) {
      const reflect = ACTIVITIES.filter((a) => a.kind === "reflect");
      const r = seededPick(reflect, seed + d);
      items.push({
        id: `${r.id}-d${d}`,
        title: r.title,
        kind: r.kind,
        minutes: REFLECT_MINUTES,
        detail: r.detail,
        rationale: "A short close so the day's effort is not lost.",
        difficulty: "easy",
      });
    }
    if (d === 2 || d === 5) {
      const optional = ACTIVITIES.filter((a) => a.outdoors);
      const o = seededPick(optional, seed + d * 7);
      items.push({
        id: `${o.id}-opt-d${d}`,
        title: o.title,
        kind: o.kind,
        minutes: 10,
        detail: o.detail,
        rationale: "Optional. Skipping this costs you nothing.",
        difficulty: "easy",
        optional: true,
      });
    }

    // Attach a knowledge module to learn-type items so learning ends in action.
    const learnItem = items.find((i) => i.kind === "learn");
    if (learnItem) {
      const relevant = recommendKnowledge(answers, 7);
      learnItem.knowledgeId = relevant[Math.min(d, relevant.length - 1)]?.id;
    }

    days.push({ day: d, label: DAY_LABELS[d], items });
  }

  return {
    generatedAt: new Date().toISOString(),
    source: "deterministic",
    note: planNote(answers),
    days,
  };
}

function planNote(answers: AssessmentAnswers): string {
  const free = answers.freeTimeMinutes ?? 30;
  const structure = answers.structure ?? "balanced";
  if (structure === "very-flexible")
    return `Two things a day, well under your ${free} minutes. Everything else in your day stays yours.`;
  if (structure === "structured")
    return `A defined shape for about ${free} minutes a day, with the rest of your time deliberately unplanned.`;
  return `Built around roughly ${free} minutes a day. It intentionally does not fill the whole window.`;
}

/* ---------------------------- Profile ---------------------------- */

const PATTERNS: {
  id: string;
  test: (a: AssessmentAnswers) => number;
  title: string;
  summary: (a: AssessmentAnswers) => string;
  strategy: string;
}[] = [
  {
    id: "curious-builder",
    test: (a) => (a.wants.includes("Learning") ? 2 : 0) + (a.preferredModes.includes("Building things") || a.preferredModes.includes("Coding") ? 2 : 0) + (a.interests.includes("Technology") || a.interests.includes("Coding") ? 1 : 0),
    title: "The Curious Builder",
    summary: () => "You have no shortage of curiosity. Your opportunity is turning unplanned screen time into small things you actually finish.",
    strategy: "Keep one small buildable project alive at all times, so there is always something specific to return to.",
  },
  {
    id: "passive-loop",
    test: (a) => (a.vulnerableMoments.includes("Whenever I'm bored") ? 2 : 0) + (a.blockers.includes("I don't know what to do") ? 2 : 0) + (a.timeSinks.includes("Short-form content") ? 1 : 0),
    title: "The Passive-Time Loop",
    summary: () => "You do not lack free time. Your opportunity is deciding what to do with it before boredom decides for you.",
    strategy: "Decide the alternative in advance. A named activity beats a general intention every time.",
  },
  {
    id: "scattered-starter",
    test: (a) => (a.blockers.includes("I start too big") ? 2 : 0) + (a.blockers.includes("I lose motivation") ? 2 : 0) + (a.timeSinks.includes("Procrastination") ? 1 : 0),
    title: "The Ambitious Starter",
    summary: () => "You start with real intent and the plans tend to be too large. Your opportunity is shrinking the first step until it is trivially doable.",
    strategy: "Every activity gets a two-minute version. Momentum is the goal, not volume.",
  },
  {
    id: "stretched",
    test: (a) => (a.blockers.includes("I have too little time") ? 2 : 0) + ((a.freeTimeMinutes ?? 60) <= 20 ? 2 : 0) + (a.lifeStage === "work" ? 1 : 0),
    title: "The Time-Squeezed Regular",
    summary: () => "Your free time comes in small pieces. Your opportunity is making those pieces count rather than waiting for a clear evening.",
    strategy: "Design around ten to fifteen minute blocks that stand alone and need no setup.",
  },
  {
    id: "connector",
    test: (a) => (a.wants.includes("Social connection") ? 3 : 0) + (a.successCriteria.includes("Meeting people / communities") ? 2 : 0),
    title: "The Quiet Connector",
    summary: () => "The activities you value most involve other people. Your opportunity is making connection routine rather than spontaneous.",
    strategy: "Prioritise recurring, low-effort social arrangements over one-off plans.",
  },
  {
    id: "evening-drift",
    test: (a) => (a.vulnerableMoments.includes("Before bed") ? 2 : 0) + (a.vulnerableMoments.includes("Evening") ? 2 : 0),
    title: "The Evening Drift",
    summary: () => "Your days mostly hold together; evenings are where time disappears. Your opportunity is giving the evening a default that is not a feed.",
    strategy: "One named evening activity, decided before the evening arrives.",
  },
];

export function generateProfile(answers: AssessmentAnswers): Profile {
  const scored = PATTERNS.map((p) => ({ p, s: p.test(answers) })).sort((a, b) => b.s - a.s);
  const best = scored[0].s > 0 ? scored[0].p : PATTERNS[1];

  const strengths: string[] = [];
  if (answers.wants.includes("Learning")) strengths.push("Genuinely curious");
  if (answers.preferredModes.includes("Building things") || answers.preferredModes.includes("Coding")) strengths.push("Prefers making over watching");
  if (answers.preferredModes.includes("Reading")) strengths.push("Comfortable with long-form attention");
  if (answers.wants.includes("Social connection")) strengths.push("Values people over content");
  if (answers.preferredModes.includes("Exercise/movement")) strengths.push("Already moves regularly");
  if (answers.structure === "structured" || answers.structure === "balanced") strengths.push("Willing to follow a plan");
  if (answers.interests.length >= 5) strengths.push("Wide range of interests");
  if (!strengths.length) strengths.push("Willing to look at how your time is spent");

  const friction: string[] = [];
  const momentLabels: Record<string, string> = {
    "Right after waking up": "Mornings start on a screen",
    "During study/work": "Task-switching during work",
    Afternoon: "Afternoon dips",
    Evening: "Evening drift",
    "Before bed": "Late-night scrolling",
    "Whenever I'm bored": "Boredom has no default answer",
    "Whenever something feels difficult": "Difficulty triggers escape",
  };
  for (const m of answers.vulnerableMoments.slice(0, 2)) friction.push(momentLabels[m] ?? m);
  const blockerLabels: Record<string, string> = {
    "I forget": "No reminder in the moment",
    "I don't know what to do": "Nothing specific decided in advance",
    "I get bored": "Activities lose novelty quickly",
    "I start too big": "First steps are too large",
    "I have too little time": "Free time arrives in fragments",
    "I lose motivation": "Motivation is doing the work instead of routine",
    "I get distracted": "Environment interrupts easily",
    "I prefer spontaneous activities": "Structure feels restrictive",
  };
  for (const b of answers.blockers.slice(0, 2)) friction.push(blockerLabels[b] ?? b);
  if (!friction.length) friction.push("Unplanned time tends to fill itself");

  const priorities = answers.wants.slice(0, 3);
  if (!priorities.length) priorities.push("More meaningful free time");

  return {
    title: best.title,
    summary: best.summary(answers),
    strengths: strengths.slice(0, 4),
    frictionPoints: friction.slice(0, 4),
    priorities,
    strategy: best.strategy,
  };
}

/* ------------------------------ Reset ------------------------------ */

const MOOD_TO_KIND: Record<string, ActivityKind[]> = {
  Learn: ["learn"],
  Build: ["build"],
  Create: ["create"],
  Move: ["move", "outdoors"],
  Read: ["read"],
  Think: ["reflect"],
  Connect: ["connect"],
};

export function generateReset(
  minutes: number,
  mood: string,
  answers: AssessmentAnswers,
  signals: EngineSignals = {},
): ResetSuggestion {
  const weights = kindWeights(answers, signals);
  const seed = hashString(`${minutes}:${mood}:${(signals.completions ?? []).length}:${answers.interests.join()}`);

  let kinds = MOOD_TO_KIND[mood];
  if (!kinds) {
    // "Surprise me" — pick a well-weighted kind the user has not just done.
    const sorted = (Object.keys(weights) as ActivityKind[]).sort((a, b) => weights[b] - weights[a]);
    kinds = [sorted[seed % Math.min(4, sorted.length)]];
  }

  const pool = ACTIVITIES.filter((a) => kinds.includes(a.kind) && a.minMinutes <= minutes)
    .map((a) => ({ a, s: scoreActivity(a, answers, weights) }))
    .sort((x, y) => y.s - x.s);

  const primary = (pool[seed % Math.max(1, Math.min(3, pool.length))] ?? pool[0])?.a
    ?? ACTIVITIES.find((a) => a.minMinutes <= minutes)!;

  const steps: ResetSuggestion["steps"] = [];

  if (minutes <= 5) {
    steps.push({ minutes, kind: primary.kind, text: primary.detail });
  } else if (minutes <= 10) {
    steps.push({ minutes: minutes - 3, kind: primary.kind, text: primary.detail });
    steps.push({ minutes: 3, kind: "reflect", text: "Write one sentence about what you just did." });
  } else {
    const mainShare = Math.round(minutes * 0.55);
    const secondShare = Math.round(minutes * 0.3);
    const rest = Math.max(3, minutes - mainShare - secondShare);
    const secondary = ACTIVITIES.filter((a) => a.kind !== primary.kind && a.minMinutes <= secondShare)
      .map((a) => ({ a, s: scoreActivity(a, answers, weights) }))
      .sort((x, y) => y.s - x.s)[seed % 3]?.a;

    steps.push({ minutes: mainShare, kind: primary.kind, text: primary.detail });
    if (secondary) steps.push({ minutes: secondShare, kind: secondary.kind, text: secondary.detail });
    steps.push({ minutes: rest, kind: "reflect", text: "Note what you would do differently next time." });
  }

  const interest = primary.interests?.find((i) => answers.interests.includes(i));
  const trigger = answers.vulnerableMoments.includes("Whenever I'm bored")
    ? "you tend to lose time when you are bored"
    : answers.timeSinks.includes("Short-form content")
      ? "short-form content is where your time usually goes"
      : "unplanned time is where your day tends to slip";

  return {
    id: `reset-${seed}`,
    minutes,
    mood,
    title: primary.title,
    why: interest
      ? `You said you enjoy ${interest.toLowerCase()}, and that ${trigger}. This uses the first to answer the second.`
      : `You said that ${trigger}. This gives that moment a specific answer instead of a feed.`,
    steps,
    source: "deterministic",
  };
}

/* --------------------------- Knowledge --------------------------- */

const INTEREST_TO_CATEGORY: Record<string, string[]> = {
  Technology: ["Technology", "Science"],
  Science: ["Science"],
  Business: ["Career", "Money basics"],
  "Money basics": ["Money basics"],
  History: ["History", "Culture"],
  Psychology: ["Psychology", "Habits"],
  Philosophy: ["Philosophy"],
  Art: ["Creativity"],
  Music: ["Creativity"],
  Books: ["Learning", "Culture"],
  Coding: ["Technology", "Career"],
  Sports: ["Science", "Habits"],
  Nature: ["Science"],
  Languages: ["Learning"],
  DIY: ["Practical life skills"],
  Cooking: ["Practical life skills"],
  Photography: ["Creativity"],
  Writing: ["Creativity", "Communication"],
  Entrepreneurship: ["Career", "Money basics"],
  Culture: ["Culture", "History"],
};

export function recommendKnowledge(answers: AssessmentAnswers, limit = 6) {
  const wanted = new Set<string>();
  for (const i of answers.interests) for (const c of INTEREST_TO_CATEGORY[i] ?? []) wanted.add(c);
  if (answers.wants.includes("Focus")) wanted.add("Habits");
  if (answers.wants.includes("Learning")) wanted.add("Learning");
  if (answers.wants.includes("Social connection")) { wanted.add("Relationships"); wanted.add("Communication"); }
  if (answers.timeSinks.includes("Short-form content")) { wanted.add("Psychology"); wanted.add("Technology"); }

  const seed = hashString(answers.interests.join() + answers.wants.join());

  return [...KNOWLEDGE]
    .map((k) => {
      let s = wanted.has(k.category) ? 3 : 0;
      if (answers.blockers.includes("I start too big") && k.tags.includes("habits")) s += 1.5;
      if (answers.blockers.includes("I get distracted") && k.tags.includes("focus")) s += 1.5;
      s += ((hashString(k.id) + seed) % 100) / 400; // stable tie-break
      return { k, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.k);
}

export function dailyKnowledge(answers: AssessmentAnswers, date = new Date()) {
  const dayKey = date.toISOString().slice(0, 10);
  const pool = recommendKnowledge(answers, 12);
  return pool[hashString(dayKey) % pool.length];
}

/* -------------------------- Explore/Community -------------------------- */

export function recommendHobbies(answers: AssessmentAnswers, limit = 6) {
  return [...HOBBIES]
    .map((h) => ({ h, s: h.interests.filter((i) => answers.interests.includes(i)).length * 2 + (hashString(h.id) % 10) / 20 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.h);
}

export function recommendCommunities(answers: AssessmentAnswers, isMinor: boolean, limit = 8) {
  return [...COMMUNITIES]
    .filter((c) => (isMinor ? c.minorFriendly : true))
    .map((c) => ({ c, s: c.interests.filter((i) => answers.interests.includes(i)).length * 2 + (hashString(c.id) % 10) / 20 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.c);
}

export function dailyChallenge(date = new Date()) {
  return CHALLENGES[hashString(date.toISOString().slice(0, 10)) % CHALLENGES.length];
}

/* --------------------------- Weekly review --------------------------- */

export function generateReview(
  answers: AssessmentAnswers,
  completions: CompletionRecord[],
  skips: SkipRecord[],
  knowledgeCompleted: string[],
): WeeklyReview {
  const since = Date.now() - 7 * 864e5;
  const recent = completions.filter((c) => new Date(c.completedAt).getTime() >= since);

  const byKind = new Map<ActivityKind, number>();
  for (const c of recent) byKind.set(c.kind, (byKind.get(c.kind) ?? 0) + 1);
  const favorite = [...byKind.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);

  const skipByKind = new Map<ActivityKind, number>();
  for (const s of skips) skipByKind.set(s.kind, (skipByKind.get(s.kind) ?? 0) + 1);
  const skipped = [...skipByKind.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => k);

  const minutes = recent.reduce((n, c) => n + c.minutes, 0);
  const emerging = answers.interests.slice(0, 3);

  let narrative: string;
  if (!recent.length) {
    narrative = "Nothing logged yet this week. That is information, not a verdict — try one ten-minute item and see what happens.";
  } else if (favorite.length && skipped.length) {
    narrative = `You consistently finish ${favorite[0]} activities and repeatedly pass on ${skipped[0]} ones. Next week leans further into what you actually do.`;
  } else if (favorite.length) {
    narrative = `${recent.length} activities completed, mostly ${favorite[0]}. Steady, and worth keeping central.`;
  } else {
    narrative = `${recent.length} activities completed this week.`;
  }

  return {
    weekOf: new Date().toISOString().slice(0, 10),
    completed: recent.length,
    minutes,
    knowledge: knowledgeCompleted.length,
    favoriteKinds: favorite,
    skippedKinds: skipped,
    emergingInterests: emerging,
    narrative,
    source: "deterministic",
  };
}

/* ----------------------------- Metrics ----------------------------- */

export function computeMetrics(
  plan: WeeklyPlan | null,
  completions: CompletionRecord[],
  knowledgeCompleted: string[],
  resetSessions: { completed: boolean }[],
) {
  const planned = plan?.days.flatMap((d) => d.items).filter((i) => !i.optional).length ?? 0;
  const distinctKinds = new Set(completions.map((c) => c.kind)).size;

  const days = new Set(completions.map((c) => c.completedAt.slice(0, 10)));
  const last7 = [...Array(7)].map((_, i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const activeDays = last7.filter((d) => days.has(d)).length;

  // Streak: consecutive days ending today or yesterday.
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    if (days.has(d)) streak++;
    else if (i === 0) continue; // today not done yet does not break it
    else break;
  }

  const actionFollowed = completions.filter((c) => c.origin === "knowledge").length;

  return {
    consistency: Math.round((activeDays / 7) * 100),
    variety: Math.round((distinctKinds / 9) * 100),
    learning: knowledgeCompleted.length,
    action: knowledgeCompleted.length ? Math.round((actionFollowed / knowledgeCompleted.length) * 100) : 0,
    focus: completions.filter((c) => c.kind === "focus").length,
    intentionalSessions: completions.length + resetSessions.filter((r) => r.completed).length,
    minutes: completions.reduce((n, c) => n + c.minutes, 0),
    activeDays,
    streak,
    planned,
    completionRate: planned ? Math.round((completions.filter((c) => c.origin === "plan").length / planned) * 100) : 0,
  };
}
