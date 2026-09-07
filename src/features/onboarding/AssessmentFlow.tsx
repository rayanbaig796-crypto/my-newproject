"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Pip, type PipExpression } from "@/components/character/Pip";
import { Wordmark } from "@/components/Wordmark";
import { QUESTIONS, pipForSelection, type Question } from "./questions";
import { DRAFT_KEY, emptyAnswers, readState, saveAssessment } from "@/lib/state";
import { track } from "@/lib/analytics";
import { generatePlan, generateProfile } from "@/lib/recommendations/engine";
import type { AssessmentAnswers } from "@/types";

interface Draft { answers?: Partial<AssessmentAnswers>; step?: number }

function loadDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null; // a corrupt draft is simply ignored
  }
}
import { useReducedMotion } from "@/hooks/useUserState";

type Phase = "questions" | "generating" | "error";

export function AssessmentFlow() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AssessmentAnswers>(emptyAnswers);
  const [phase, setPhase] = useState<Phase>("questions");
  const [restored, setRestored] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [genStage, setGenStage] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const startedRef = useRef(false);

  /* ---- draft restore: a refresh must never destroy progress ----
     Read synchronously via a lazy initialiser rather than an effect, so the
     restored answers are present on the very first client render. */
  useEffect(() => {
    const id = setTimeout(() => {
      const draft = loadDraft();
      if (draft) {
        if (draft.answers) setAnswers({ ...emptyAnswers, ...draft.answers });
        if (typeof draft.step === "number") setStep(Math.min(draft.step, QUESTIONS.length - 1));
      } else {
        const existing = readState();
        if (existing.assessmentCompletedAt) setAnswers(existing.answers);
      }
      setRestored(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, step }));
    } catch {
      /* ignore */
    }
  }, [answers, step, restored]);

  useEffect(() => {
    if (restored && !startedRef.current) {
      startedRef.current = true;
      track("assessment_started");
    }
  }, [restored]);

  const q = QUESTIONS[step];
  const progress = ((step + (phase === "generating" ? 1 : 0)) / QUESTIONS.length) * 100;

  const selected: string[] = useMemo(() => {
    const v = answers[q.key];
    if (Array.isArray(v)) return v as string[];
    if (v === null || v === undefined) return [];
    return [String(v)];
  }, [answers, q.key]);

  const pipExpression: PipExpression =
    phase === "generating" ? (genStage < 2 ? "thinking" : "celebrating") : pipForSelection(q.key, selected);

  const toggle = useCallback(
    (value: string) => {
      setAnswers((prev) => {
        if (q.kind === "single") {
          const parsed = q.key === "freeTimeMinutes" ? Number(value) : value;
          return { ...prev, [q.key]: parsed } as AssessmentAnswers;
        }
        const cur = (prev[q.key] as string[]) ?? [];
        const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
        return { ...prev, [q.key]: next } as AssessmentAnswers;
      });
    },
    [q.kind, q.key],
  );

  const addOther = useCallback(() => {
    const text = otherText.trim().slice(0, 40);
    if (!text) return;
    setAnswers((prev) => {
      const cur = (prev[q.key] as string[]) ?? [];
      if (cur.includes(text)) return prev;
      return { ...prev, [q.key]: [...cur, text] } as AssessmentAnswers;
    });
    setOtherText("");
  }, [otherText, q.key]);

  const canAdvance = selected.length >= q.min;
  const isLast = step === QUESTIONS.length - 1;

  const goNext = useCallback(() => {
    if (!canAdvance) return;
    if (isLast) {
      void generate();
      return;
    }
    setStep((s) => s + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAdvance, isLast]);

  const goBack = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);

  useEffect(() => {
    if (phase === "questions") headingRef.current?.focus();
  }, [step, phase]);

  /* ------------------------- generation ------------------------- */
  async function generate() {
    setPhase("generating");
    setGenStage(0);
    track("assessment_completed", { questions: QUESTIONS.length });

    const stageTimers = [
      setTimeout(() => setGenStage(1), reduced ? 0 : 420),
      setTimeout(() => setGenStage(2), reduced ? 0 : 950),
    ];

    const startedAt = Date.now();

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers, completions: [], skips: [], adjustments: [] }),
      });

      let profile, plan;
      if (res.ok) {
        const data = await res.json();
        profile = data.profile;
        plan = data.plan;
      } else {
        // Server unreachable or rejected: the same engine runs client-side.
        profile = generateProfile(answers);
        plan = generatePlan(answers);
      }

      // Give the reveal a floor of ~1.1s so it reads as a sequence, never longer.
      const elapsed = Date.now() - startedAt;
      if (!reduced && elapsed < 1100) await new Promise((r) => setTimeout(r, 1100 - elapsed));

      saveAssessment(answers, profile, plan);
      track("plan_generated", { source: plan.source });
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      router.push("/results");
    } catch {
      // Absolute last resort — still produce a plan rather than an error page.
      try {
        const profile = generateProfile(answers);
        const plan = generatePlan(answers);
        saveAssessment(answers, profile, plan);
        router.push("/results");
      } catch {
        setErrorMsg("Something went wrong building your plan.");
        setPhase("error");
      }
    } finally {
      stageTimers.forEach(clearTimeout);
    }
  }

  if (!restored) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <p className="text-sm text-muted">Loading…</p>
      </div>
    );
  }

  if (phase === "generating") return <GeneratingScreen stage={genStage} expression={pipExpression} />;

  if (phase === "error") {
    return (
      <div className="grid min-h-dvh place-items-center px-5">
        <div className="max-w-md text-center">
          <Pip expression="encouraging" size={80} />
          <h1 className="mt-4 font-display text-[26px] font-semibold">{errorMsg}</h1>
          <p className="mt-2 text-[15px] text-ink-soft">
            Your answers are saved. Trying again will usually work.
          </p>
          <Button className="mt-6" onClick={() => void generate()}>Try again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Wordmark size={18} />
          <p className="tabular text-[13px] text-muted" aria-hidden>
            {step + 1} of {QUESTIONS.length}
          </p>
        </div>
        <div
          className="h-[3px] w-full bg-line"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Assessment progress"
        >
          <div
            className="h-full bg-signal"
            style={{ width: `${progress}%`, transition: reduced ? "none" : "width 320ms cubic-bezier(0.22,0.61,0.36,1)" }}
          />
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:py-12">
        <div key={step} style={{ animation: reduced ? undefined : "rise 340ms cubic-bezier(0.22,0.61,0.36,1) both" }}>
          <div className="flex items-start gap-4">
            <div className="hidden shrink-0 sm:block">
              <Pip expression={pipExpression} size={64} />
            </div>
            <div className="min-w-0 flex-1">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-[27px] font-semibold leading-[1.12] outline-none sm:text-[33px]"
              >
                {q.title}
              </h1>
              {q.help && <p className="measure mt-2.5 text-[15px] leading-relaxed text-ink-soft">{q.help}</p>}
            </div>
          </div>

          <QuestionBody
            question={q}
            selected={selected}
            onToggle={toggle}
            otherText={otherText}
            setOtherText={setOtherText}
            onAddOther={addOther}
          />
        </div>
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-paper/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3.5">
          <Button variant="ghost" onClick={goBack} disabled={step === 0}>Back</Button>
          <div className="flex items-center gap-3">
            {q.min === 0 && !selected.length && (
              <span className="hidden text-[13px] text-muted sm:inline">Skipping is fine</span>
            )}
            <Button onClick={goNext} disabled={!canAdvance}>
              {isLast ? "Build my plan" : q.min === 0 && !selected.length ? "Skip" : "Continue"}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* --------------------------- question body --------------------------- */

function QuestionBody({
  question,
  selected,
  onToggle,
  otherText,
  setOtherText,
  onAddOther,
}: {
  question: Question;
  selected: string[];
  onToggle: (v: string) => void;
  otherText: string;
  setOtherText: (v: string) => void;
  onAddOther: () => void;
}) {
  const isSingle = question.kind === "single";
  const custom = selected.filter((s) => !question.options.some((o) => o.value === s));

  if (question.kind === "cards") {
    return (
      <div className="mt-7">
        <div role="group" aria-label={question.title} className="flex flex-wrap gap-2">
          {question.options.map((o) => {
            const on = selected.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(o.value)}
                className={`rounded-full border px-4 py-2.5 text-[14.5px] font-medium transition-all duration-150 ease-[cubic-bezier(0.22,0.61,0.36,1)] hover:-translate-y-[1px] motion-reduce:hover:translate-y-0 ${
                  on
                    ? "border-ink bg-ink text-paper-2"
                    : "border-line-strong bg-surface hover:border-ink"
                }`}
              >
                {o.label}
              </button>
            );
          })}
          {custom.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed
              onClick={() => onToggle(c)}
              className="rounded-full border border-ink bg-ink px-4 py-2.5 text-[14.5px] font-medium text-paper-2"
            >
              {c}
            </button>
          ))}
        </div>
        {question.allowOther && (
          <OtherInput value={otherText} onChange={setOtherText} onAdd={onAddOther} label="Add another interest" />
        )}
        <SelectionCount n={selected.length} min={question.min} />
      </div>
    );
  }

  return (
    <div className="mt-7">
      <div role={isSingle ? "radiogroup" : "group"} aria-label={question.title} className="grid gap-2.5 sm:grid-cols-2">
        {question.options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              role={isSingle ? "radio" : undefined}
              aria-checked={isSingle ? on : undefined}
              aria-pressed={isSingle ? undefined : on}
              onClick={() => onToggle(o.value)}
              className={`group flex items-start gap-3 rounded-[14px] border p-4 text-left transition-all duration-150 ease-[cubic-bezier(0.22,0.61,0.36,1)] hover:-translate-y-[1.5px] motion-reduce:hover:translate-y-0 ${
                on
                  ? "border-ink bg-surface shadow-[0_0_0_1px_var(--color-ink),0_6px_16px_-12px_rgba(17,32,28,0.5)]"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span
                aria-hidden
                className={`mt-[3px] grid size-[19px] shrink-0 place-items-center border transition-colors ${
                  isSingle ? "rounded-full" : "rounded-[6px]"
                } ${on ? "border-ink bg-ink text-paper-2" : "border-line-strong bg-paper-2"}`}
              >
                {on && (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ strokeDasharray: 24, animation: "drawCheck 260ms cubic-bezier(0.22,0.61,0.36,1) both" }}
                    />
                  </svg>
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-[15.5px] font-medium leading-snug">{o.label}</span>
                {o.hint && <span className="mt-0.5 block text-[13.5px] leading-relaxed text-muted">{o.hint}</span>}
              </span>
            </button>
          );
        })}
        {custom.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed
            onClick={() => onToggle(c)}
            className="flex items-start gap-3 rounded-[14px] border border-ink bg-surface p-4 text-left"
          >
            <span aria-hidden className="mt-[3px] grid size-[19px] shrink-0 place-items-center rounded-[6px] border border-ink bg-ink text-paper-2">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-[15.5px] font-medium leading-snug">{c}</span>
          </button>
        ))}
      </div>

      {question.allowOther && (
        <OtherInput value={otherText} onChange={setOtherText} onAdd={onAddOther} label="Something else" />
      )}
      {!isSingle && <SelectionCount n={selected.length} min={question.min} />}
    </div>
  );
}

function OtherInput({
  value,
  onChange,
  onAdd,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: () => void;
  label: string;
}) {
  const id = `other-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className="mt-4 flex items-end gap-2">
      <div className="flex-1">
        <label htmlFor={id} className="block text-[13px] font-medium text-ink-soft">{label}</label>
        <input
          id={id}
          type="text"
          value={value}
          maxLength={40}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
          placeholder="Type and press enter"
          className="mt-1.5 h-11 w-full rounded-[11px] border border-line-strong bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-muted focus:border-ink"
        />
      </div>
      <Button variant="secondary" onClick={onAdd} disabled={!value.trim()}>Add</Button>
    </div>
  );
}

function SelectionCount({ n, min }: { n: number; min: number }) {
  return (
    <p aria-live="polite" className="mt-4 text-[13px] text-muted">
      {n === 0
        ? min > 0 ? `Choose at least ${min}.` : "Nothing selected — that is a valid answer."
        : `${n} selected${min > 0 && n < min ? ` · choose at least ${min}` : ""}`}
    </p>
  );
}

/* -------------------------- generating screen -------------------------- */

const STAGES = ["Reading your answers", "Finding the pattern", "Building your week"];

function GeneratingScreen({ stage, expression }: { stage: number; expression: PipExpression }) {
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm text-center" role="status" aria-live="polite">
        <Pip expression={expression} size={110} />
        <h1 className="mt-6 font-display text-[24px] font-semibold">Building your week</h1>
        <ul className="mt-6 space-y-3 text-left">
          {STAGES.map((s, i) => (
            <li key={s} className="flex items-center gap-3">
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-300 ${
                  i <= stage ? "border-signal bg-signal text-white" : "border-line-strong"
                }`}
                aria-hidden
              >
                {i < stage && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                    <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className={`text-[15px] transition-colors ${i <= stage ? "text-ink" : "text-muted"}`}>{s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
