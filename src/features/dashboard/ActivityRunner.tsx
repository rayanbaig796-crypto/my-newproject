"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { KindIcon } from "@/components/ui/Icon";
import type { PlanItem } from "@/types";
import { Modal } from "@/components/ui/Modal";

/** Kept out of the component body so render stays pure. */
const nowMs = () => Date.now();

/**
 * A focus timer that is deliberately dull to look at.
 * The screen should be boring so the activity is where attention goes.
 */
export function ActivityRunner({
  item,
  onClose,
  onComplete,
}: {
  item: PlanItem;
  onClose: () => void;
  onComplete: () => void;
}) {
  const total = item.minutes * 60;
  const [left, setLeft] = useState(total);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const startRef = useRef(0);
  const accumulated = useRef(0);

  useEffect(() => {
    if (paused || finished) return;
    startRef.current = nowMs();
    const id = setInterval(() => {
      const elapsed = accumulated.current + (nowMs() - startRef.current) / 1000;
      const remaining = Math.max(0, total - elapsed);
      setLeft(remaining);
      if (remaining <= 0) setFinished(true);
    }, 250);
    return () => {
      accumulated.current += (nowMs() - startRef.current) / 1000;
      clearInterval(id);
    };
  }, [paused, finished, total]);

  const mins = Math.floor(left / 60);
  const secs = Math.floor(left % 60);
  const pct = ((total - left) / total) * 100;

  return (
    <Modal onClose={onClose} label={`Session: ${item.title}`}>
      <div className="text-center">
        <span className="inline-grid size-11 place-items-center rounded-[12px] bg-signal-soft text-signal">
          <KindIcon kind={item.kind} size={21} />
        </span>
        <h2 className="mt-3 font-display text-[22px] font-semibold leading-snug">{item.title}</h2>
        <p className="measure mx-auto mt-2 text-[15px] leading-relaxed text-ink-soft">{item.detail}</p>

        {!finished ? (
          <>
            <p className="tabular mt-7 font-display text-[58px] font-semibold leading-none" aria-live="off">
              {mins}:{String(secs).padStart(2, "0")}
            </p>
            <div
              className="mx-auto mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Session progress"
            >
              <div className="h-full rounded-full bg-signal transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-4 text-[13.5px] text-muted">
              Put this tab in the background. It keeps running.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button variant="secondary" onClick={() => setPaused((p) => !p)}>
                {paused ? "Resume" : "Pause"}
              </Button>
              <Button onClick={() => setFinished(true)}>I&rsquo;m done</Button>
              <Button variant="ghost" onClick={onClose}>Close</Button>
            </div>
          </>
        ) : (
          <div className="mt-6">
            <Pip expression="celebrating" size={88} />
            <p className="mt-3 font-display text-[21px] font-semibold">Session finished</p>
            <p className="measure mx-auto mt-1.5 text-[15px] leading-relaxed text-ink-soft">
              You chose what to do with that time instead of letting a feed choose for you.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button size="lg" onClick={onComplete}>Complete activity</Button>
              <Button variant="ghost" onClick={onClose}>Not yet</Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
