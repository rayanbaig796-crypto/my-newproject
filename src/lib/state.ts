"use client";

import type {
  AssessmentAnswers,
  CompletionRecord,
  Profile,
  SkipRecord,
  UserState,
  WeeklyPlan,
  WeeklyReview,
} from "@/types";

/**
 * Local-first state.
 *
 * Onboarding works with no account: everything lives in localStorage under one
 * versioned key. When a user signs in, the same snapshot is mirrored to the
 * server (see /api/state) so it survives devices. The client is never the
 * authority for anything security-sensitive — only for the user's own plan.
 */

export const STATE_KEY = "unrot.state.v1";
export const DRAFT_KEY = "unrot.assessment.draft.v1";

export const emptyAnswers: AssessmentAnswers = {
  wants: [],
  timeSinks: [],
  vulnerableMoments: [],
  lifeStage: null,
  freeTimeMinutes: null,
  preferredModes: [],
  interests: [],
  structure: null,
  blockers: [],
  successCriteria: [],
};

export const emptyState: UserState = {
  version: 1,
  answers: emptyAnswers,
  assessmentCompletedAt: null,
  profile: null,
  plan: null,
  completions: [],
  skips: [],
  savedKnowledge: [],
  knowledgeCompleted: [],
  resetSessions: [],
  reviews: [],
  adjustments: [],
  displayName: null,
};

type Listener = (s: UserState) => void;
const listeners = new Set<Listener>();
let cache: UserState | null = null;

function isBrowser() {
  return typeof window !== "undefined";
}

export function readState(): UserState {
  if (!isBrowser()) return emptyState;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) {
      cache = emptyState;
      return cache;
    }
    const parsed = JSON.parse(raw) as Partial<UserState>;
    cache = {
      ...emptyState,
      ...parsed,
      answers: { ...emptyAnswers, ...(parsed.answers ?? {}) },
    };
    return cache;
  } catch {
    cache = emptyState;
    return cache;
  }
}

export function writeState(next: UserState) {
  cache = next;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(next));
    } catch {
      /* quota or private mode — the app continues in memory */
    }
    window.dispatchEvent(new CustomEvent("unrot:state"));
  }
  listeners.forEach((l) => l(next));
}

export function updateState(fn: (s: UserState) => UserState) {
  writeState(fn(readState()));
}

export function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STATE_KEY) {
      cache = null;
      l(readState());
    }
  };
  if (isBrowser()) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    if (isBrowser()) window.removeEventListener("storage", onStorage);
  };
}

export function resetAllData() {
  cache = null;
  if (isBrowser()) {
    window.localStorage.removeItem(STATE_KEY);
    window.localStorage.removeItem(DRAFT_KEY);
  }
  writeState({ ...emptyState });
}

/* ------------------------------ mutations ------------------------------ */

export function saveAssessment(answers: AssessmentAnswers, profile: Profile, plan: WeeklyPlan) {
  updateState((s) => ({
    ...s,
    answers,
    profile,
    plan,
    assessmentCompletedAt: new Date().toISOString(),
  }));
}

export function setPlan(plan: WeeklyPlan) {
  updateState((s) => ({ ...s, plan }));
}

export function addCompletion(record: Omit<CompletionRecord, "id" | "completedAt">) {
  const full: CompletionRecord = {
    ...record,
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    completedAt: new Date().toISOString(),
  };
  updateState((s) => ({ ...s, completions: [...s.completions, full] }));
  return full;
}

export function removeCompletion(itemId: string) {
  updateState((s) => ({ ...s, completions: s.completions.filter((c) => c.itemId !== itemId) }));
}

export function addSkip(skip: Omit<SkipRecord, "at">) {
  updateState((s) => ({ ...s, skips: [...s.skips, { ...skip, at: new Date().toISOString() }] }));
}

export function toggleSavedKnowledge(id: string) {
  updateState((s) => ({
    ...s,
    savedKnowledge: s.savedKnowledge.includes(id)
      ? s.savedKnowledge.filter((k) => k !== id)
      : [...s.savedKnowledge, id],
  }));
}

export function markKnowledgeComplete(id: string) {
  updateState((s) => ({
    ...s,
    knowledgeCompleted: s.knowledgeCompleted.includes(id)
      ? s.knowledgeCompleted
      : [...s.knowledgeCompleted, id],
  }));
}

export function addResetSession(minutes: number, mood: string, completed: boolean) {
  updateState((s) => ({
    ...s,
    resetSessions: [...s.resetSessions, { at: new Date().toISOString(), minutes, mood, completed }],
  }));
}

export function completeLastReset() {
  updateState((s) => {
    const sessions = [...s.resetSessions];
    for (let i = sessions.length - 1; i >= 0; i--) {
      if (!sessions[i].completed) {
        sessions[i] = { ...sessions[i], completed: true };
        break;
      }
    }
    return { ...s, resetSessions: sessions };
  });
}

export function addReview(review: WeeklyReview, adjustment?: string) {
  updateState((s) => ({
    ...s,
    reviews: [...s.reviews, review],
    adjustments: adjustment ? [...s.adjustments, adjustment].slice(-8) : s.adjustments,
  }));
}

export function setAnswers(answers: AssessmentAnswers) {
  updateState((s) => ({ ...s, answers }));
}

export function hasOnboarded(s: UserState = readState()) {
  return Boolean(s.assessmentCompletedAt && s.plan);
}

/** Which day of the plan we are on (0-6), based on generation date. */
export function currentPlanDay(plan: WeeklyPlan | null): number {
  if (!plan) return 0;
  const start = new Date(plan.generatedAt);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - start.getTime()) / 864e5);
  return Math.max(0, Math.min(6, diff));
}
