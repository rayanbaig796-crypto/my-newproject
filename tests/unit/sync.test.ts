import { describe, expect, it } from "vitest";
import { mergeState, toPayload } from "@/lib/sync";
import { emptyState } from "@/lib/state";
import type { UserState } from "@/types";

/**
 * The merge rule that matters: syncing must never cost a user progress they
 * already earned, on either side.
 */

function completion(id: string, minutes = 10) {
  return {
    id,
    itemId: `item-${id}`,
    kind: "learn" as const,
    title: `Task ${id}`,
    minutes,
    origin: "plan" as const,
    completedAt: "2026-09-01T10:00:00.000Z",
  };
}

const base = (over: Partial<UserState> = {}): UserState => ({ ...emptyState, ...over });

describe("mergeState", () => {
  it("returns the local copy untouched when there is nothing remote", () => {
    const local = base({ completions: [completion("a")] });
    expect(mergeState(local, null)).toEqual(local);
  });

  it("unions completions from both sides without duplicating", () => {
    const local = base({ completions: [completion("a"), completion("b")] });
    const merged = mergeState(local, { completions: [completion("b"), completion("c")] });
    expect(merged.completions.map((c) => c.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("keeps local progress when the server snapshot is empty", () => {
    const local = base({ completions: [completion("a")], knowledgeCompleted: ["k-1"] });
    const merged = mergeState(local, { completions: [], knowledgeCompleted: [] });
    expect(merged.completions).toHaveLength(1);
    expect(merged.knowledgeCompleted).toEqual(["k-1"]);
  });

  it("restores server progress into a fresh browser", () => {
    const merged = mergeState(base(), {
      completions: [completion("x")],
      savedKnowledge: ["k-9"],
      knowledgeCompleted: ["k-8"],
    });
    expect(merged.completions).toHaveLength(1);
    expect(merged.savedKnowledge).toEqual(["k-9"]);
    expect(merged.knowledgeCompleted).toEqual(["k-8"]);
  });

  it("prefers the newer assessment for the plan itself", () => {
    const local = base({
      assessmentCompletedAt: "2026-01-01T00:00:00.000Z",
      profile: { title: "Local", summary: "s", strengths: [], frictionPoints: [], priorities: [], strategy: "x" },
    });
    const merged = mergeState(local, {
      assessmentCompletedAt: "2026-06-01T00:00:00.000Z",
      profile: { title: "Remote", summary: "s", strengths: [], frictionPoints: [], priorities: [], strategy: "x" },
    });
    expect(merged.profile?.title).toBe("Remote");
    expect(merged.assessmentCompletedAt).toBe("2026-06-01T00:00:00.000Z");
  });

  it("keeps the local assessment when it is the newer one", () => {
    const local = base({
      assessmentCompletedAt: "2026-06-01T00:00:00.000Z",
      profile: { title: "Local", summary: "s", strengths: [], frictionPoints: [], priorities: [], strategy: "x" },
    });
    const merged = mergeState(local, {
      assessmentCompletedAt: "2026-01-01T00:00:00.000Z",
      profile: { title: "Remote", summary: "s", strengths: [], frictionPoints: [], priorities: [], strategy: "x" },
    });
    expect(merged.profile?.title).toBe("Local");
  });

  it("adopts a remote plan when the browser has none", () => {
    const remotePlan = {
      generatedAt: "2026-05-01T00:00:00.000Z",
      note: "n",
      source: "deterministic" as const,
      days: [],
    };
    const merged = mergeState(base(), { plan: remotePlan, assessmentCompletedAt: "2026-05-01T00:00:00.000Z" });
    expect(merged.plan).toEqual(remotePlan);
  });

  it("deduplicates weekly reviews by week", () => {
    const review = (weekOf: string) => ({
      weekOf, completed: 3, minutes: 40, knowledge: 1,
      narrative: "n", source: "deterministic" as const,
      favoriteKinds: [], skippedKinds: [], emergingInterests: [],
    });
    const merged = mergeState(base({ reviews: [review("2026-W20")] }), {
      reviews: [review("2026-W20"), review("2026-W21")],
    });
    expect(merged.reviews).toHaveLength(2);
  });

  it("merges reset sessions from both devices", () => {
    const session = (at: string) => ({ at, minutes: 15, mood: "Restless", completed: true });
    const merged = mergeState(base({ resetSessions: [session("2026-09-01T09:00:00.000Z")] }), {
      resetSessions: [session("2026-09-02T09:00:00.000Z")],
    });
    expect(merged.resetSessions).toHaveLength(2);
  });
});

describe("toPayload", () => {
  it("mirrors only the user's own plan data", () => {
    const keys = Object.keys(toPayload(base({ displayName: "Ada" })));
    expect(keys).not.toContain("displayName");
    expect(keys).not.toContain("version");
    expect(keys).toContain("plan");
    expect(keys).toContain("completions");
  });

  it("round-trips through JSON unchanged", () => {
    const state = base({ completions: [completion("a")], savedKnowledge: ["k-1"] });
    const payload = toPayload(state);
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
  });
});
