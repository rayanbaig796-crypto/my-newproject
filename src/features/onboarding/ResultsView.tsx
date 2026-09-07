"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { Wordmark } from "@/components/Wordmark";
import { KindIcon, KIND_LABEL } from "@/components/ui/Icon";
import { useUserState, useReducedMotion } from "@/hooks/useUserState";

/**
 * The reveal. Sections appear in sequence rather than all at once, because
 * this is the moment the product has to feel like it understood something.
 */
export function ResultsView() {
  const { state, hydrated } = useUserState();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [revealed, setRevealed] = useState(reduced ? 4 : 0);

  useEffect(() => {
    if (hydrated && !state.profile) router.replace("/assessment");
  }, [hydrated, state.profile, router]);

  useEffect(() => {
    const schedule = reduced ? [0, 0, 0, 0] : [260, 620, 980, 1320];
    const timers = schedule.map((ms, i) => setTimeout(() => setRevealed(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [reduced]);

  if (!hydrated) {
    return <div className="grid min-h-dvh place-items-center"><p className="text-sm text-muted">Loading…</p></div>;
  }
  if (!state.profile || !state.plan) {
    return (
      <div className="grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <Pip expression="curious" size={80} />
          <h1 className="mt-4 font-display text-[24px] font-semibold">No plan yet</h1>
          <ButtonLink href="/assessment" className="mt-5">Take the assessment</ButtonLink>
        </div>
      </div>
    );
  }

  const { profile, plan } = state;
  const day1 = plan.days[0];
  const reveal = (i: number) => ({
    opacity: revealed >= i ? 1 : 0,
    transform: revealed >= i ? "none" : "translateY(12px)",
    transition: reduced ? "none" : "opacity 420ms ease, transform 480ms cubic-bezier(0.22,0.61,0.36,1)",
  });

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Wordmark size={18} />
          <Link href="/app" className="rounded text-[14px] font-medium text-ink-soft transition-colors hover:text-ink">
            Skip to dashboard
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        <div style={reveal(1)}>
          <p className="text-[15px] font-medium text-signal">We found your starting point.</p>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <Pip expression="curious" size={92} title="Pip" />
            <div className="min-w-0">
              <h1 className="font-display text-[34px] font-semibold leading-[1.06] sm:text-[44px]">{profile.title}</h1>
              <p className="measure mt-3 text-[16.5px] leading-relaxed text-ink-soft">{profile.summary}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3" style={reveal(2)}>
          <Panel title="Your strengths" items={profile.strengths} tone="positive" />
          <Panel title="Where time leaks" items={profile.frictionPoints} tone="neutral" />
          <Panel title="Your priorities" items={profile.priorities} tone="accent" />
        </div>

        <div className="mt-4 rounded-[16px] border border-line bg-surface p-5" style={reveal(2)}>
          <p className="text-[13px] font-medium text-muted">The approach we&rsquo;ll take</p>
          <p className="mt-1.5 text-[16px] leading-relaxed">{profile.strategy}</p>
        </div>

        <section className="mt-12" style={reveal(3)}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-[24px] font-semibold sm:text-[28px]">Your first day</h2>
            <p className="text-[13.5px] text-muted">{plan.note}</p>
          </div>

          <ul className="mt-5 space-y-2.5">
            {day1.items.map((item, i) => (
              <li
                key={item.id}
                className={`rounded-[15px] border p-4 sm:p-5 ${
                  item.optional ? "border-dashed border-line-strong" : "border-line bg-surface"
                }`}
                style={{
                  ...reveal(3),
                  transitionDelay: reduced ? undefined : `${i * 80}ms`,
                }}
              >
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-[11px] bg-signal-soft text-signal">
                    <KindIcon kind={item.kind} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-[16.5px] font-medium leading-snug">{item.title}</p>
                      <span className="tabular text-[13.5px] text-muted">
                        {item.minutes} min{item.optional ? " · optional" : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">{item.detail}</p>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{item.rationale}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-[13.5px] text-muted">
            Six more days are ready. {plan.source === "ai" ? "Generated with AI personalisation." : "Generated by the built-in recommendation engine."}
          </p>
        </section>

        <section className="mt-12 rounded-[18px] border border-ink bg-ink p-6 text-paper-2 sm:p-8" style={reveal(4)}>
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="min-w-0 max-w-md">
              <h2 className="font-display text-[24px] font-semibold">Want to save your plan?</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-paper-2/72">
                Your plan already works and lives in this browser. An account only exists so it survives a new phone or
                a cleared cache. No card, no email verification loop.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href="/signup" variant="secondary" size="md">Create an account</ButtonLink>
              <Button variant="ghost" className="text-paper-2 hover:bg-white/10" onClick={() => router.push("/app")}>
                Continue without one
              </Button>
            </div>
          </div>
        </section>

        <div className="mt-8 flex justify-center">
          <ButtonLink href="/app" size="lg">Go to today&rsquo;s plan</ButtonLink>
        </div>
      </main>
    </div>
  );
}

function Panel({ title, items, tone }: { title: string; items: string[]; tone: "positive" | "neutral" | "accent" }) {
  const styles = {
    positive: "border-line bg-surface",
    neutral: "border-line bg-paper-2",
    accent: "border-signal/25 bg-signal-soft",
  }[tone];

  return (
    <div className={`rounded-[16px] border p-5 ${styles}`}>
      <h2 className="font-display text-[16px] font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((i) => (
          <li key={i} className="flex gap-2.5 text-[14.5px] leading-snug text-ink-soft">
            <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-signal" />
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

export { KIND_LABEL };
