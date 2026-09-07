"use client";

import { useEffect, useState } from "react";
import { Pip } from "@/components/character/Pip";
import { KindIcon } from "@/components/ui/Icon";
import type { ActivityKind } from "@/types";
import { useReducedMotion } from "@/hooks/useUserState";

/**
 * The one orchestrated motion moment on the site.
 *
 * A stack of identical grey bars (a feed, rendered as pure repetition) folds
 * into a single line and re-forms as five named, finite activities.
 * It runs once on load, and can be replayed by the visitor.
 */

const OUTCOMES: { kind: ActivityKind; label: string; minutes: number }[] = [
  { kind: "learn", label: "Learn one idea", minutes: 8 },
  { kind: "build", label: "Build something small", minutes: 20 },
  { kind: "move", label: "Walk, no headphones", minutes: 15 },
  { kind: "connect", label: "Message one person", minutes: 5 },
  { kind: "reflect", label: "Write what changed", minutes: 4 },
];

const BAR_WIDTHS = [92, 74, 88, 63, 81, 70, 95, 58, 86, 77];

type Phase = "feed" | "collapse" | "emerge";

export function HeroDemo() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("feed");
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    // All state changes are scheduled, never synchronous within the effect.
    const timers = reduced
      ? [setTimeout(() => setPhase("emerge"), 0)]
      : [
          setTimeout(() => setPhase("feed"), 0),
          setTimeout(() => setPhase("collapse"), 1500),
          setTimeout(() => setPhase("emerge"), 2350),
        ];
    return () => timers.forEach(clearTimeout);
  }, [runId, reduced]);

  const pipExpression =
    phase === "feed" ? "resting" : phase === "collapse" ? "thinking" : "curious";

  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-[22px] border border-line-strong bg-surface shadow-[0_24px_60px_-40px_rgba(17,32,28,0.55)]">
        {/* window chrome, kept minimal */}
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
          </div>
          <p className="text-[11.5px] font-medium text-muted">
            {phase === "feed" ? "8:47pm · 40 minutes free" : phase === "collapse" ? "one decision" : "8:47pm · 40 minutes used"}
          </p>
        </div>

        <div className="relative h-[330px] p-5 sm:h-[352px]">
          {/* Phase 1 — the feed */}
          <div
            aria-hidden={phase !== "feed"}
            className="absolute inset-5 flex flex-col gap-2.5"
            style={{
              opacity: phase === "feed" ? 1 : 0,
              transform: phase === "feed" ? "none" : "scaleY(0.06)",
              transformOrigin: "center",
              transition: reduced ? "none" : "opacity 320ms ease, transform 520ms cubic-bezier(0.7,0,0.35,1)",
              pointerEvents: "none",
            }}
          >
            {BAR_WIDTHS.map((w, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <div className="size-6 shrink-0 rounded-md bg-[#e4e2dc]" />
                <div className="h-6 rounded-md bg-[#e9e7e1]" style={{ width: `${w}%` }} />
              </div>
            ))}
            <p className="pt-1 text-[12px] font-medium text-muted">
              Same shape, forever. No ending built in.
            </p>
          </div>

          {/* Phase 3 — the replacement */}
          <ul
            aria-hidden={phase !== "emerge"}
            className="absolute inset-5 flex flex-col justify-center gap-2.5"
            style={{ pointerEvents: "none" }}
          >
            {OUTCOMES.map((o, i) => (
              <li
                key={o.label}
                className="flex items-center gap-3 rounded-[13px] border border-line bg-paper-2 px-3.5 py-3"
                style={{
                  opacity: phase === "emerge" ? 1 : 0,
                  transform: phase === "emerge" ? "none" : "translateY(14px)",
                  transition: reduced
                    ? "none"
                    : `opacity 380ms ease ${i * 90}ms, transform 460ms cubic-bezier(0.22,0.61,0.36,1) ${i * 90}ms`,
                }}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-signal-soft text-signal">
                  <KindIcon kind={o.kind} size={17} />
                </span>
                <span className="flex-1 text-[14.5px] font-medium">{o.label}</span>
                <span className="tabular text-[13px] text-muted">{o.minutes} min</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Pip sits on the edge of the frame and reacts to the phase */}
      <div className="pointer-events-none absolute -bottom-6 -left-5 hidden sm:block">
        <Pip expression={pipExpression} size={92} title="Pip, the UNROT companion" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 sm:pl-[84px]">
        <p className="text-[13px] leading-snug text-ink-soft">
          Same forty minutes. The difference is that something was decided.
        </p>
        <button
          type="button"
          onClick={() => setRunId((n) => n + 1)}
          className="shrink-0 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[12.5px] font-medium transition-colors hover:border-ink"
        >
          Play again
        </button>
      </div>
    </div>
  );
}
