"use client";

import { emptyAnswers, emptyState, readState, writeState, subscribe } from "@/lib/state";
import type { UserState } from "@/types";

/**
 * Local-first synchronisation.
 *
 * The browser is the working copy: everything keeps functioning with no
 * account and no network. When a session exists, the same snapshot is mirrored
 * to /api/state so it survives a new device. Conflicts are resolved by
 * "most progress wins" rather than last-write-wins, because the failure mode
 * that actually hurts a user is losing completions they earned.
 */

/** Fields that are safe to mirror. Deliberately excludes anything server-owned. */
export type SyncPayload = Pick<
  UserState,
  | "answers"
  | "assessmentCompletedAt"
  | "profile"
  | "plan"
  | "completions"
  | "skips"
  | "savedKnowledge"
  | "knowledgeCompleted"
  | "resetSessions"
  | "reviews"
  | "adjustments"
>;

export function toPayload(s: UserState): SyncPayload {
  return {
    answers: s.answers,
    assessmentCompletedAt: s.assessmentCompletedAt,
    profile: s.profile,
    plan: s.plan,
    completions: s.completions,
    skips: s.skips,
    savedKnowledge: s.savedKnowledge,
    knowledgeCompleted: s.knowledgeCompleted,
    resetSessions: s.resetSessions,
    reviews: s.reviews,
    adjustments: s.adjustments,
  };
}

const uniqueBy = <T>(rows: T[], key: (row: T) => string): T[] => {
  const seen = new Map<string, T>();
  for (const row of rows) seen.set(key(row), row);
  return [...seen.values()];
};

/**
 * Union-merge a remote snapshot with whatever is in this browser.
 * Completed work is additive; the newest assessment wins for the plan itself.
 */
export function mergeState(local: UserState, remote: Partial<SyncPayload> | null): UserState {
  if (!remote) return local;

  const localTime = Date.parse(local.assessmentCompletedAt ?? "") || 0;
  const remoteTime = Date.parse(remote.assessmentCompletedAt ?? "") || 0;
  const remoteIsNewer = remoteTime > localTime;

  return {
    ...local,
    answers: remoteIsNewer ? { ...emptyAnswers, ...(remote.answers ?? {}) } : local.answers,
    assessmentCompletedAt: remoteIsNewer
      ? (remote.assessmentCompletedAt ?? null)
      : local.assessmentCompletedAt,
    profile: remoteIsNewer ? (remote.profile ?? local.profile) : (local.profile ?? remote.profile ?? null),
    plan: remoteIsNewer ? (remote.plan ?? local.plan) : (local.plan ?? remote.plan ?? null),

    // Progress is never discarded by a sync.
    completions: uniqueBy([...(remote.completions ?? []), ...local.completions], (c) => c.id),
    skips: uniqueBy([...(remote.skips ?? []), ...local.skips], (s) => `${s.itemId}:${s.at}`),
    resetSessions: uniqueBy(
      [...(remote.resetSessions ?? []), ...local.resetSessions],
      (r) => `${r.at}`,
    ),
    reviews: uniqueBy([...(remote.reviews ?? []), ...local.reviews], (r) => r.weekOf),
    savedKnowledge: [...new Set([...(remote.savedKnowledge ?? []), ...local.savedKnowledge])],
    knowledgeCompleted: [
      ...new Set([...(remote.knowledgeCompleted ?? []), ...local.knowledgeCompleted]),
    ],
    adjustments: local.adjustments.length ? local.adjustments : (remote.adjustments ?? []),
  };
}

/** Send the current snapshot up. Silent on failure — the app is offline-tolerant. */
export async function pushState(state: UserState = readState()): Promise<boolean> {
  try {
    const res = await fetch("/api/state", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(toPayload(state)),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Pull the server snapshot and merge it into the browser.
 * Returns false when there is no session, which is a normal state, not an error.
 */
export async function pullState(): Promise<boolean> {
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return false;
    const data = (await res.json()) as { state: Partial<SyncPayload> | null };
    if (!data.state) return false;

    const merged = mergeState(readState(), data.state);
    writeState(merged);

    // The merge may contain local work the server has not seen.
    void pushState(merged);
    return true;
  } catch {
    return false;
  }
}

/* --------------------------- background mirroring --------------------------- */

let started = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let signedIn = false;

export function setSignedIn(value: boolean) {
  signedIn = value;
}

/**
 * Mirrors state changes to the server, debounced so a burst of completions
 * costs one request. Safe to call repeatedly; only the first call binds.
 */
export function startSync(): () => void {
  if (started || typeof window === "undefined") return () => {};
  started = true;

  const unsubscribe = subscribe(() => {
    if (!signedIn) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pushState(), 1200);
  });

  const onLeave = () => {
    if (!signedIn || !timer) return;
    clearTimeout(timer);
    timer = null;
    // Best-effort flush that survives the page going away.
    try {
      navigator.sendBeacon?.(
        "/api/state",
        new Blob([JSON.stringify(toPayload(readState()))], { type: "application/json" }),
      );
    } catch {
      /* nothing more we can do */
    }
  };
  window.addEventListener("pagehide", onLeave);

  return () => {
    started = false;
    unsubscribe();
    window.removeEventListener("pagehide", onLeave);
  };
}

/** Clears the browser copy on sign-out so a shared device does not leak a plan. */
export function clearLocalAfterSignOut() {
  setSignedIn(false);
  writeState({ ...emptyState });
}
