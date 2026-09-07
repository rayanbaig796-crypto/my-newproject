"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { KindIcon, KIND_LABEL } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { useUserState } from "@/hooks/useUserState";
import { computeMetrics, generateReview, generatePlan } from "@/lib/recommendations/engine";
import { addReview, setPlan } from "@/lib/state";
import { track } from "@/lib/analytics";
import { KNOWLEDGE } from "@/content/knowledge";
import type { ActivityKind, WeeklyReview } from "@/types";

const ADJUSTMENTS = [
  "More learning", "More creativity", "More movement",
  "More social activities", "More structure", "Less structure", "Keep it similar",
];

export function ProgressView() {
  const { state, hydrated } = useUserState();
  const [review, setReview] = useState<WeeklyReview | null>(null);
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeMetrics(state.plan, state.completions, state.knowledgeCompleted, state.resetSessions),
    [state.plan, state.completions, state.knowledgeCompleted, state.resetSessions],
  );

  const byKind = useMemo(() => {
    const m = new Map<ActivityKind, number>();
    for (const c of state.completions) m.set(c.kind, (m.get(c.kind) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [state.completions]);

  // Anchored on mount so render stays pure and SSR/client agree.
  const [anchor, setAnchor] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setAnchor(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  const week = useMemo(() => {
    const base = anchor ?? 0;
    const days = [...Array(7)].map((_, i) => {
      const d = new Date(base - (6 - i) * 864e5);
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        label: d.toLocaleDateString(undefined, { weekday: "narrow" }),
        count: anchor ? state.completions.filter((c) => c.completedAt.slice(0, 10) === key).length : 0,
      };
    });
    return days;
  }, [state.completions, anchor]);

  // Headroom so one completion does not paint a full-height bar.
  const maxDay = Math.max(3, ...week.map((d) => d.count));

  if (!hydrated) return <div className="p-6"><p className="text-sm text-muted">Loading…</p></div>;

  async function runReview() {
    setLoading(true);
    let result: WeeklyReview;
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          answers: state.answers,
          completions: state.completions,
          skips: state.skips,
          knowledgeCompleted: state.knowledgeCompleted,
        }),
      });
      if (!res.ok) throw new Error();
      result = (await res.json()).review;
    } catch {
      result = generateReview(state.answers, state.completions, state.skips, state.knowledgeCompleted);
    }
    setReview(result);
    setLoading(false);
    track("weekly_review_completed");
  }

  function applyAdjustment(adj: string) {
    if (!review) return;
    addReview(review, adj);
    const next = generatePlan(state.answers, {
      completions: state.completions,
      skips: state.skips,
      adjustments: [adj],
    });
    setPlan(next);
    setApplied(adj);
    track("plan_generated", { source: "adjustment" });
  }

  const hasData = state.completions.length > 0;

  return (
    <main id="main" className="mx-auto max-w-4xl px-5 py-7 sm:py-10">
      <h1 className="font-display text-[28px] font-semibold sm:text-[34px]">Progress</h1>
      <p className="measure mt-1.5 text-[15px] text-ink-soft">
        These describe your habits with this product. They are not a measure of intelligence, health, or worth.
      </p>

      {!hasData ? (
        <div className="mt-8">
          <EmptyState
            expression="calm"
            title="Complete your first activity and your progress will appear here"
            body="Nothing to show yet, and that is fine. One ten-minute activity is enough to start a pattern."
            action={<ButtonLink href="/app">Go to today&rsquo;s plan</ButtonLink>}
          />
        </div>
      ) : (
        <>
          <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Intentional sessions" value={metrics.intentionalSessions} hint="Activities and resets you chose" />
            <Stat label="Minutes redirected" value={metrics.minutes} hint="Time you chose how to use" />
            <Stat label="Knowledge completed" value={metrics.learning} hint={`of ${KNOWLEDGE.length} available`} />
            <Stat
              label="Days active this week"
              value={`${metrics.activeDays}/7`}
              hint={metrics.streak > 0 ? `${metrics.streak}-day run` : "No run yet"}
            />
          </section>

          <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
            <h2 className="font-display text-[18px] font-semibold">Last seven days</h2>
            <div className="mt-5 flex items-end justify-between gap-2" role="img" aria-label={`Activities per day: ${week.map((d) => `${d.label} ${d.count}`).join(", ")}`}>
              {week.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[42px] rounded-t-[7px] transition-[height] duration-500 ${d.count ? "bg-signal" : "bg-line"}`}
                      style={{ height: `${Math.max(4, (d.count / maxDay) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[12px] text-muted">{d.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[18px] border border-line bg-surface p-6">
              <h2 className="font-display text-[18px] font-semibold">What you actually choose</h2>
              {byKind.length ? (
                <ul className="mt-4 space-y-2.5">
                  {byKind.slice(0, 6).map(([kind, n]) => (
                    <li key={kind} className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-signal-soft text-signal">
                        <KindIcon kind={kind} size={16} />
                      </span>
                      <span className="flex-1 text-[15px]">{KIND_LABEL[kind]}</span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full bg-ink" style={{ width: `${(n / byKind[0][1]) * 100}%` }} />
                      </div>
                      <span className="tabular w-6 text-right text-[13.5px] text-muted">{n}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[14.5px] text-muted">Nothing recorded yet.</p>
              )}
            </div>

            <div className="rounded-[18px] border border-line bg-surface p-6">
              <h2 className="font-display text-[18px] font-semibold">Balance</h2>
              <dl className="mt-4 space-y-4">
                <Meter label="Consistency" value={metrics.consistency} hint="Days you did something planned" />
                <Meter label="Variety" value={metrics.variety} hint="Range of activity types" />
                <Meter label="Knowledge into action" value={metrics.action} hint="Modules that became a real action" />
              </dl>
            </div>
          </section>

          {/* Weekly review */}
          <section className="mt-4 rounded-[18px] border-2 border-ink bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-[20px] font-semibold">Your week</h2>
                <p className="measure mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">
                  A short read on what happened and one decision about next week. Once a week is plenty.
                </p>
              </div>
              {!review && (
                <Button onClick={() => void runReview()} loading={loading}>
                  {loading ? "Reading your week" : "Review my week"}
                </Button>
              )}
            </div>

            {review && (
              <div className="mt-5" style={{ animation: "rise 380ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
                <div className="flex items-start gap-4">
                  <Pip expression={review.completed > 0 ? "celebrating" : "encouraging"} size={60} still />
                  <p className="flex-1 text-[16px] leading-relaxed">{review.narrative}</p>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <MiniStat label="Completed" value={review.completed} />
                  <MiniStat label="Minutes" value={review.minutes} />
                  <MiniStat label="Learned" value={review.knowledge} />
                  <MiniStat label="Favourite" value={review.favoriteKinds[0] ? KIND_LABEL[review.favoriteKinds[0]] : "—"} />
                </dl>

                {review.skippedKinds.length > 0 && (
                  <p className="mt-4 rounded-[12px] bg-paper-2 px-4 py-3 text-[14.5px] leading-relaxed text-ink-soft">
                    You have passed on {review.skippedKinds.map((k) => KIND_LABEL[k].toLowerCase()).join(" and ")} more than once.
                    Next week will suggest those less rather than repeating them at you.
                  </p>
                )}

                {!applied ? (
                  <div className="mt-6">
                    <h3 className="text-[15px] font-medium">What should change next week?</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ADJUSTMENTS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => applyAdjustment(a)}
                          className="rounded-full border border-line-strong bg-paper-2 px-3.5 py-2 text-[14px] font-medium transition-colors hover:border-ink"
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-[14px] border border-line bg-paper-2 p-4">
                    <p className="text-[15px] font-medium">Next week is rebuilt around &ldquo;{applied.toLowerCase()}&rdquo;.</p>
                    <ButtonLink href="/app" className="mt-3" size="sm">See the new plan</ButtonLink>
                  </div>
                )}
              </div>
            )}

            {!review && state.completions.length < 3 && (
              <p className="mt-4 rounded-[12px] border border-dashed border-line-strong p-4 text-[14.5px] text-muted">
                Give yourself a few days and we&rsquo;ll start showing patterns worth acting on.
              </p>
            )}
          </section>

          <p className="mt-6 text-[13.5px] leading-relaxed text-muted">
            Missed a day? Nothing is lost and nothing is reset. Start again whenever suits you.
          </p>
        </>
      )}
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="rounded-[16px] border border-line bg-surface p-5">
      <p className="tabular font-display text-[30px] font-semibold leading-none">{value}</p>
      <p className="mt-2 text-[14px] font-medium">{label}</p>
      <p className="mt-0.5 text-[12.5px] text-muted">{hint}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[12px] bg-paper-2 p-3.5">
      <dt className="text-[12.5px] text-muted">{label}</dt>
      <dd className="tabular mt-0.5 font-display text-[19px] font-semibold">{value}</dd>
    </div>
  );
}

function Meter({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <dt className="text-[14.5px] font-medium">{label}</dt>
        <dd className="tabular text-[13.5px] text-muted">{value}%</dd>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`${label}: ${value} percent`}>
        <div className="h-full rounded-full bg-signal transition-[width] duration-700" style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <p className="mt-1 text-[12.5px] text-muted">{hint}</p>
    </div>
  );
}
