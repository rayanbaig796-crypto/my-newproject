"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip, type PipExpression } from "@/components/character/Pip";
import { KindIcon } from "@/components/ui/Icon";
import { useReducedMotion, useUserState } from "@/hooks/useUserState";
import { addCompletion, addResetSession, completeLastReset } from "@/lib/state";
import { generateReset } from "@/lib/recommendations/engine";
import { track } from "@/lib/analytics";
import type { ResetSuggestion } from "@/types";

const nowMs = () => Date.now();

type Stage = "time" | "mood" | "loading" | "result" | "done";

const TIMES = [5, 10, 20, 30, 60] as const;
const MOODS = [
  { value: "Learn", label: "Learn something", kind: "learn" as const },
  { value: "Build", label: "Make something", kind: "build" as const },
  { value: "Create", label: "Create", kind: "create" as const },
  { value: "Move", label: "Move", kind: "move" as const },
  { value: "Read", label: "Read", kind: "read" as const },
  { value: "Think", label: "Think", kind: "reflect" as const },
  { value: "Connect", label: "Connect", kind: "connect" as const },
  { value: "Surprise me", label: "Surprise me", kind: "focus" as const },
];

/**
 * impulse → interruption → choice → action
 * Two taps maximum before something concrete appears.
 */
export function ResetFlow() {
  const { state } = useUserState();
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<Stage>("time");
  const [minutes, setMinutes] = useState<number | null>(null);
  const [mood, setMood] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<ResetSuggestion | null>(null);
  const [degraded, setDegraded] = useState(false);

  async function requestSuggestion(mins: number, chosenMood: string) {
    setStage("loading");
    setDegraded(false);
    track("reset_started", { minutes: mins, mood: chosenMood });
    addResetSession(mins, chosenMood, false);

    const startedAt = nowMs();
    let result: ResetSuggestion;

    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          minutes: mins,
          mood: chosenMood,
          answers: state.answers,
          completions: state.completions.slice(-20),
        }),
      });
      if (!res.ok) throw new Error("bad response");
      const data = await res.json();
      result = data.suggestion;
    } catch {
      // Offline or server down: identical engine runs locally.
      result = generateReset(mins, chosenMood, state.answers, { completions: state.completions });
      setDegraded(true);
    }

    const elapsed = nowMs() - startedAt;
    if (!reduced && elapsed < 700) await new Promise((r) => setTimeout(r, 700 - elapsed));

    setSuggestion(result);
    setStage("result");
  }

  function finish() {
    if (!suggestion) return;
    addCompletion({
      itemId: suggestion.id,
      kind: suggestion.steps[0]?.kind ?? "focus",
      title: suggestion.title,
      minutes: suggestion.minutes,
      origin: "reset",
    });
    completeLastReset();
    track("reset_completed", { minutes: suggestion.minutes, mood: suggestion.mood });
    setStage("done");
  }

  function restart() {
    setStage("time");
    setMinutes(null);
    setMood(null);
    setSuggestion(null);
  }

  const pip: PipExpression =
    stage === "time" ? "curious"
    : stage === "mood" ? "thinking"
    : stage === "loading" ? "thinking"
    : stage === "done" ? "celebrating"
    : "focused";

  return (
    <main id="main" className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
      <div className="text-center">
        <Pip expression={pip} size={92} title="Pip" />
      </div>

      {stage === "time" && (
        <section style={{ animation: reduced ? undefined : "rise 340ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
          <h1 className="mt-5 text-center font-display text-[30px] font-semibold leading-tight sm:text-[38px]">
            You were about to scroll.
          </h1>
          <p className="measure mx-auto mt-3 text-center text-[16.5px] leading-relaxed text-ink-soft">
            That is a completely normal impulse. Let&rsquo;s just put something specific in its place.
          </p>

          <h2 className="mt-9 text-center text-[15px] font-medium text-muted">How much time do you have?</h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {TIMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setMinutes(t); setStage("mood"); }}
                className="rounded-[15px] border border-line-strong bg-surface py-5 transition-all duration-150 hover:-translate-y-[2px] hover:border-ink motion-reduce:hover:translate-y-0"
              >
                <span className="tabular block font-display text-[26px] font-semibold leading-none">{t}</span>
                <span className="mt-1 block text-[12.5px] text-muted">{t === 60 ? "min +" : "min"}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {stage === "mood" && minutes && (
        <section style={{ animation: reduced ? undefined : "rise 340ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
          <h1 className="mt-5 text-center font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
            You have {minutes} minutes.
          </h1>
          <p className="mt-2 text-center text-[16px] text-ink-soft">What do you want right now?</p>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => { setMood(m.value); void requestSuggestion(minutes, m.value); }}
                className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-4 text-left transition-all duration-150 hover:-translate-y-[2px] hover:border-ink motion-reduce:hover:translate-y-0"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-signal-soft text-signal">
                  <KindIcon kind={m.kind} size={18} />
                </span>
                <span className="text-[15.5px] font-medium">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-5 text-center">
            <Button variant="ghost" onClick={() => setStage("time")}>Change the time</Button>
          </div>
        </section>
      )}

      {stage === "loading" && (
        <div className="mt-8 text-center" role="status" aria-live="polite">
          <p className="font-display text-[22px] font-semibold">Finding something worth {minutes} minutes…</p>
          <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-line">
            <div className="h-full w-1/3 rounded-full bg-signal" style={{ animation: reduced ? undefined : "shimmerLine 1s linear infinite" }} />
          </div>
        </div>
      )}

      {stage === "result" && suggestion && (
        <section style={{ animation: reduced ? undefined : "rise 380ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
          <p className="mt-5 text-center text-[14.5px] font-medium text-signal">
            Your {suggestion.minutes}-minute alternative
          </p>
          <h1 className="mt-2 text-center font-display text-[30px] font-semibold leading-tight sm:text-[36px]">
            {suggestion.title}
          </h1>

          <ol className="mt-7 space-y-2.5">
            {suggestion.steps.map((s, i) => (
              <li
                key={i}
                className="flex items-start gap-3.5 rounded-[15px] border border-line bg-surface p-4"
                style={{
                  animation: reduced ? undefined : `rise 400ms cubic-bezier(0.22,0.61,0.36,1) ${i * 110}ms both`,
                }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-signal-soft text-signal">
                  <KindIcon kind={s.kind} size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="tabular text-[13px] font-medium text-muted">{s.minutes} min</p>
                  <p className="mt-0.5 text-[15.5px] leading-relaxed">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-[15px] border border-line bg-paper-2 p-5">
            <p className="text-[13px] font-medium text-muted">Why this</p>
            <p className="mt-1.5 text-[15px] leading-relaxed">{suggestion.why}</p>
          </div>

          {degraded && (
            <p className="mt-3 text-center text-[13px] text-muted">
              Generated offline using the built-in engine.
            </p>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Button size="lg" onClick={finish}>Start {suggestion.minutes}-minute reset</Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => minutes && mood && void requestSuggestion(minutes, mood)}
            >
              Try something else
            </Button>
          </div>
          <div className="mt-3 text-center">
            <Button variant="ghost" onClick={restart}>Start over</Button>
          </div>
        </section>
      )}

      {stage === "done" && suggestion && (
        <section className="mt-5 text-center" style={{ animation: reduced ? undefined : "rise 380ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
          <h1 className="font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
            Nice. You chose what to do with your time.
          </h1>
          <p className="measure mx-auto mt-3 text-[16px] leading-relaxed text-ink-soft">
            Instead of letting the feed choose for you. That is the whole idea, and you just did it.
          </p>

          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-[14.5px] font-medium">
            <span className="size-1.5 rounded-full bg-signal" aria-hidden />
            +1 intentional session
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <ButtonLink href="/app" size="lg">Back to today</ButtonLink>
            <Button variant="secondary" size="lg" onClick={restart}>Another reset</Button>
          </div>
        </section>
      )}
    </main>
  );
}
