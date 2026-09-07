"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { useUserState } from "@/hooks/useUserState";
import { addCompletion, markKnowledgeComplete, toggleSavedKnowledge } from "@/lib/state";
import { track } from "@/lib/analytics";
import { KNOWLEDGE } from "@/content/knowledge";
import type { KnowledgeItem } from "@/types";

const noopSubscribe = () => () => {};

/** Read → takeaway → reflect → act. The action is the point of the page. */
export function KnowledgeReader({ item }: { item: KnowledgeItem }) {
  const { state, hydrated } = useUserState();
  const [progress, setProgress] = useState(0);
  const [actionDone, setActionDone] = useState(false);

  // The label below promises this answer is kept on the device, so it is
  // written straight to localStorage rather than held in volatile state.
  const reflectionKey = `unrot.reflection.${item.id}`;
  const [draft, setDraft] = useState<string | null>(null);

  const stored = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return window.localStorage.getItem(reflectionKey) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );

  // The stored value seeds the field; typing takes over from there.
  const reflection = draft ?? stored;

  const setReflection = useCallback(
    (value: string) => {
      setDraft(value);
      try {
        if (value.trim()) window.localStorage.setItem(reflectionKey, value);
        else window.localStorage.removeItem(reflectionKey);
      } catch {
        /* quota or private mode — the text still works for this visit */
      }
    },
    [reflectionKey],
  );

  const saved = state.savedKnowledge.includes(item.id);
  const completed = state.knowledgeCompleted.includes(item.id);

  useEffect(() => {
    track("knowledge_opened", { id: item.id, category: item.category });
  }, [item.id, item.category]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 100);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const next = useMemo(() => {
    const pool = KNOWLEDGE.filter((k) => k.category === item.category && k.id !== item.id);
    return pool[0] ?? KNOWLEDGE.find((k) => k.id !== item.id)!;
  }, [item]);

  function finish() {
    markKnowledgeComplete(item.id);
    track("knowledge_completed", { id: item.id });
  }

  function doAction() {
    setActionDone(true);
    markKnowledgeComplete(item.id);
    addCompletion({
      itemId: `${item.id}-action`,
      kind: "learn",
      title: item.title,
      minutes: item.minutes,
      origin: "knowledge",
    });
    track("knowledge_completed", { id: item.id, withAction: true });
  }

  return (
    <>
      <div
        className="fixed inset-x-0 top-0 z-40 h-[3px] bg-transparent lg:left-[236px]"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Reading progress"
      >
        <div className="h-full bg-signal transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>

      <main id="main" className="mx-auto max-w-2xl px-5 py-7 sm:py-10">
        <Link href="/app/learn" className="rounded text-[14px] font-medium text-muted transition-colors hover:text-ink">
          ← All knowledge
        </Link>

        <article className="mt-5">
          <p className="text-[13.5px] font-medium text-signal">{item.category} · {item.minutes} min read</p>
          <h1 className="mt-2 font-display text-[32px] font-semibold leading-[1.1] sm:text-[40px]">{item.title}</h1>

          <div className="mt-7 space-y-5">
            {item.body.map((p, i) => (
              <p key={i} className="text-[17px] leading-[1.68] text-ink-soft">{p}</p>
            ))}
          </div>

          <section className="mt-9 rounded-[18px] border-2 border-ink bg-surface p-6">
            <h2 className="text-[13px] font-medium text-muted">The takeaway</h2>
            <p className="mt-2 font-display text-[20px] font-semibold leading-snug">{item.takeaway}</p>
          </section>

          <section className="mt-4 rounded-[18px] border border-line bg-paper-2 p-6">
            <h2 className="text-[13px] font-medium text-muted">Think about it</h2>
            <p className="mt-2 text-[17px] leading-relaxed">{item.reflection}</p>
            <label htmlFor="reflection" className="mt-4 block text-[13.5px] font-medium text-ink-soft">
              Your answer (stays on this device, never sent anywhere)
            </label>
            <textarea
              id="reflection"
              rows={3}
              value={reflection}
              maxLength={800}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="A sentence is enough."
              className="mt-2 w-full resize-y rounded-[12px] border border-line-strong bg-surface p-3.5 text-[15.5px] leading-relaxed outline-none transition-colors placeholder:text-muted focus:border-ink"
            />
            <p className="mt-2 text-[13px] text-muted" role="status">
              {reflection.trim() ? "Saved on this device." : "\u00a0"}
            </p>
          </section>

          <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
            <div className="flex items-start gap-4">
              <Pip expression={actionDone || completed ? "celebrating" : "encouraging"} size={56} still />
              <div className="min-w-0 flex-1">
                <h2 className="text-[13px] font-medium text-muted">Try it</h2>
                <p className="mt-1.5 text-[17px] leading-relaxed">{item.action}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Button onClick={doAction} success={actionDone || completed} disabled={actionDone}>
                    {actionDone || completed ? "Logged as done" : "I did this"}
                  </Button>
                  {!completed && !actionDone && (
                    <Button variant="ghost" onClick={finish}>Mark read only</Button>
                  )}
                  <Button variant="secondary" onClick={() => toggleSavedKnowledge(item.id)}>
                    {saved ? "Saved" : "Save for later"}
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </article>

        <section className="mt-9 border-t border-line pt-6">
          <p className="text-[15px] text-ink-soft">
            {hydrated && (completed || actionDone)
              ? "That is done. Closing this tab now is the correct move."
              : "One piece is enough for today."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <ButtonLink href="/app" variant="secondary">Back to today</ButtonLink>
            <ButtonLink href={`/app/learn/${next.id}`} variant="ghost">
              Or read: {next.title}
            </ButtonLink>
          </div>
        </section>
      </main>
    </>
  );
}
