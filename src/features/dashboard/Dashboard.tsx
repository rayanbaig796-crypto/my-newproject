"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { KindIcon } from "@/components/ui/Icon";
import { useGreeting, useUserState } from "@/hooks/useUserState";
import { addCompletion, addSkip, currentPlanDay, removeCompletion } from "@/lib/state";
import { computeMetrics, dailyChallenge } from "@/lib/recommendations/engine";
import { getKnowledge } from "@/content/knowledge";
import { track } from "@/lib/analytics";
import type { PlanItem } from "@/types";
import { ActivityRunner } from "./ActivityRunner";
import { EmptyState } from "@/components/ui/EmptyState";

export function Dashboard() {
  const { state, hydrated } = useUserState();
  const greeting = useGreeting();
  const [running, setRunning] = useState<PlanItem | null>(null);

  const dayIndex = currentPlanDay(state.plan);
  const today = state.plan?.days[dayIndex];

  const completedIds = useMemo(
    () => new Set(state.completions.map((c) => c.itemId)),
    [state.completions],
  );

  const metrics = useMemo(
    () => computeMetrics(state.plan, state.completions, state.knowledgeCompleted, state.resetSessions),
    [state.plan, state.completions, state.knowledgeCompleted, state.resetSessions],
  );

  if (!hydrated) {
    return <div className="p-6"><p className="text-sm text-muted">Loading…</p></div>;
  }

  if (!state.plan || !today) {
    return (
      <main id="main" className="mx-auto max-w-3xl px-5 py-12">
        <EmptyState
          expression="curious"
          title="You don't have a plan yet"
          body="Answer ten short questions and UNROT will build a realistic week around the time you actually have."
          action={<ButtonLink href="/assessment" size="lg">Build my plan</ButtonLink>}
        />
      </main>
    );
  }

  const items = today.items;
  const remaining = items.filter((i) => !completedIds.has(i.id));
  const primary = remaining.find((i) => !i.optional) ?? remaining[0];
  const secondary = remaining.filter((i) => i.id !== primary?.id);
  const done = items.filter((i) => completedIds.has(i.id));
  const allDone = remaining.length === 0;
  const challenge = dailyChallenge();

  function complete(item: PlanItem) {
    addCompletion({ itemId: item.id, kind: item.kind, title: item.title, minutes: item.minutes, origin: "plan" });
    track("activity_completed", { kind: item.kind, minutes: item.minutes });
    setRunning(null);
  }

  function skip(item: PlanItem) {
    addSkip({ itemId: item.id, kind: item.kind });
  }

  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-7 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[14.5px] text-muted">
            {greeting}
            {state.displayName ? `, ${state.displayName}` : ""}
          </p>
          <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
            {allDone ? "That's your day, done." : "What will you do today?"}
          </h1>
        </div>
        <div className="flex items-center gap-3 rounded-[13px] border border-line bg-surface px-4 py-2.5">
          <Pip expression={allDone ? "celebrating" : metrics.streak >= 2 ? "focused" : "calm"} size={38} still />
          <div>
            <p className="tabular text-[14.5px] font-medium leading-tight">
              {metrics.streak > 0 ? `${metrics.streak} ${metrics.streak === 1 ? "day" : "days"} of intentional time` : "A fresh start"}
            </p>
            <p className="text-[12.5px] text-muted">Day {dayIndex + 1} of your week</p>
          </div>
        </div>
      </div>

      {/* Reset — the signature entry point */}
      <ResetPortal />

      {/* Primary action */}
      {primary && (
        <section className="mt-7">
          <h2 className="text-[13px] font-medium tracking-wide text-muted">Start here</h2>
          <article className="mt-3 overflow-hidden rounded-[20px] border-2 border-ink bg-surface">
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-[10px] bg-ink text-citron">
                  <KindIcon kind={primary.kind} size={19} />
                </span>
                <span className="tabular text-[14px] font-medium text-ink-soft">{primary.minutes} minutes</span>
                <span className="text-[13px] text-muted">·</span>
                <span className="text-[13px] text-muted capitalize">{primary.difficulty}</span>
              </div>

              <h3 className="mt-4 font-display text-[26px] font-semibold leading-tight sm:text-[31px]">{primary.title}</h3>
              <p className="measure mt-2.5 text-[16px] leading-relaxed text-ink-soft">{primary.detail}</p>
              <p className="measure mt-3 text-[14px] leading-relaxed text-muted">{primary.rationale}</p>

              {primary.knowledgeId && getKnowledge(primary.knowledgeId) && (
                <Link
                  href={`/app/learn/${primary.knowledgeId}`}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg text-[14.5px] font-medium text-signal underline decoration-signal/30 underline-offset-4 hover:decoration-signal"
                >
                  Today&rsquo;s topic: {getKnowledge(primary.knowledgeId)!.title}
                </Link>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Button size="lg" onClick={() => { setRunning(primary); track("activity_started", { kind: primary.kind }); }}>
                  Start {primary.minutes}-minute session
                </Button>
                <Button variant="secondary" size="lg" onClick={() => complete(primary)}>
                  Mark complete
                </Button>
                <Button variant="ghost" onClick={() => skip(primary)}>Not today</Button>
              </div>
            </div>
          </article>
        </section>
      )}

      {allDone && (
        <section className="mt-7 rounded-[20px] border border-line bg-surface p-7 text-center">
          <Pip expression="celebrating" size={78} />
          <h2 className="mt-3 font-display text-[24px] font-semibold">
            {done.length} {done.length === 1 ? "thing" : "things"} done today
          </h2>
          <p className="measure mx-auto mt-2 text-[15.5px] leading-relaxed text-ink-soft">
            That is the whole plan for today. Anything else you do now is yours, not ours.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <ButtonLink href="/app/reset" variant="secondary">Do a Reset anyway</ButtonLink>
            <ButtonLink href="/app/progress" variant="ghost">See your progress</ButtonLink>
          </div>
        </section>
      )}

      {/* Secondary items */}
      {secondary.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[13px] font-medium tracking-wide text-muted">Also today</h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {secondary.map((item) => (
              <li key={item.id}>
                <article
                  className={`flex h-full flex-col rounded-[16px] border p-5 transition-transform duration-150 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 ${
                    item.optional ? "border-dashed border-line-strong" : "border-line bg-surface"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] bg-signal-soft text-signal">
                      <KindIcon kind={item.kind} size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[16px] font-medium leading-snug">{item.title}</h3>
                        <span className="tabular shrink-0 text-[13px] text-muted">{item.minutes}m</span>
                      </div>
                      <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{item.detail}</p>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">{item.rationale}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { setRunning(item); track("activity_started", { kind: item.kind }); }}>
                      Start
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => complete(item)}>Done</Button>
                    {item.optional && <span className="self-center text-[12.5px] text-muted">Optional</span>}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Completed today */}
      {done.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[13px] font-medium tracking-wide text-muted">Completed today</h2>
          <ul className="mt-3 space-y-2">
            {done.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-[13px] border border-line bg-paper-2 px-4 py-3"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-signal text-white">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{item.title}</span>
                <span className="tabular text-[13px] text-muted">{item.minutes}m</span>
                <button
                  type="button"
                  onClick={() => removeCompletion(item.id)}
                  className="rounded-md px-2 py-1 text-[12.5px] text-muted transition-colors hover:text-ink"
                >
                  Undo
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Daily challenge */}
      <section className="mt-8 rounded-[16px] border border-line bg-paper-2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-muted">Today&rsquo;s optional challenge</p>
            <h2 className="mt-1 font-display text-[18px] font-semibold">{challenge.title}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{challenge.detail}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              addCompletion({ itemId: challenge.id, kind: challenge.kind, title: challenge.title, minutes: challenge.minutes, origin: "plan" });
              track("activity_completed", { kind: challenge.kind, minutes: challenge.minutes });
            }}
            disabled={completedIds.has(challenge.id)}
            success={completedIds.has(challenge.id)}
          >
            {completedIds.has(challenge.id) ? "Done" : `${challenge.minutes} min`}
          </Button>
        </div>
      </section>

      {/* Rest of week */}
      <section className="mt-8">
        <h2 className="font-display text-[19px] font-semibold">The rest of your week</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {state.plan.days.slice(dayIndex + 1).map((d) => (
            <li key={d.day} className="rounded-[13px] border border-line bg-surface p-4">
              <p className="text-[13px] font-medium text-muted">{d.label}</p>
              <ul className="mt-2 space-y-1.5">
                {d.items.map((i) => (
                  <li key={i.id} className="flex items-center gap-2 text-[14px] text-ink-soft">
                    <span className="text-signal"><KindIcon kind={i.kind} size={15} /></span>
                    <span className="min-w-0 flex-1 truncate">{i.title}</span>
                    <span className="tabular shrink-0 text-[12.5px] text-muted">{i.minutes}m</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      {running && (
        <ActivityRunner
          item={running}
          onClose={() => setRunning(null)}
          onComplete={() => complete(running)}
        />
      )}
    </main>
  );
}

function ResetPortal() {
  return (
    <Link
      href="/app/reset"
      className="group relative mt-6 block overflow-hidden rounded-[20px] border border-ink bg-ink p-5 text-paper-2 transition-transform duration-200 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 sm:p-6"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full border border-citron/25"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-4 -top-24 size-56 rounded-full border border-citron/15"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-[21px] font-semibold sm:text-[24px]">I was about to scroll</p>
          <p className="mt-1 text-[14.5px] text-paper-2/70">
            Tell us how long you have. We&rsquo;ll give you something better in one tap.
          </p>
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-citron text-pine transition-transform duration-200 group-hover:scale-105 motion-reduce:group-hover:scale-100">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M20 12a8 8 0 1 1-2.6-5.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M20 4.4V9h-4.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
