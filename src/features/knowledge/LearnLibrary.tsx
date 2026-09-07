"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { KNOWLEDGE, KNOWLEDGE_CATEGORIES } from "@/content/knowledge";
import { useUserState } from "@/hooks/useUserState";
import { dailyKnowledge, recommendKnowledge } from "@/lib/recommendations/engine";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pip } from "@/components/character/Pip";
import type { KnowledgeItem } from "@/types";

type Tab = "daily" | "browse" | "saved";

/**
 * Not a feed. Fixed-length lists, explicit categories, search, and a
 * completion state — so a session has an end.
 */
export function LearnLibrary() {
  const { state, hydrated } = useUserState();
  const [tab, setTab] = useState<Tab>("daily");
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const daily = useMemo(() => dailyKnowledge(state.answers), [state.answers]);
  const recommended = useMemo(() => recommendKnowledge(state.answers, 6), [state.answers]);

  const browse = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KNOWLEDGE.filter((k) => {
      if (category && k.category !== category) return false;
      if (!q) return true;
      return (
        k.title.toLowerCase().includes(q) ||
        k.category.toLowerCase().includes(q) ||
        k.takeaway.toLowerCase().includes(q) ||
        k.tags.some((t) => t.includes(q))
      );
    });
  }, [category, query]);

  const saved = useMemo(
    () => KNOWLEDGE.filter((k) => state.savedKnowledge.includes(k.id)),
    [state.savedKnowledge],
  );

  const doneCount = state.knowledgeCompleted.length;

  if (!hydrated) return <div className="p-6"><p className="text-sm text-muted">Loading…</p></div>;

  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-7 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold sm:text-[34px]">Learn</h1>
          <p className="mt-1.5 text-[15px] text-ink-soft">
            {KNOWLEDGE.length} short pieces. Read one, do the action, close the tab.
          </p>
        </div>
        <p className="tabular rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-[13.5px]">
          {doneCount} of {KNOWLEDGE.length} completed
        </p>
      </div>

      <div role="tablist" aria-label="Knowledge views" className="mt-6 flex gap-1.5 border-b border-line">
        {([["daily", "For you"], ["browse", "Browse"], ["saved", `Saved${saved.length ? ` (${saved.length})` : ""}`]] as [Tab, string][]).map(
          ([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                tab === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {tab === "daily" && (
        <div className="mt-7">
          <section>
            <h2 className="text-[13px] font-medium text-muted">Today&rsquo;s piece</h2>
            <Link
              href={`/app/learn/${daily.id}`}
              className="mt-3 block overflow-hidden rounded-[20px] border border-ink bg-ink p-6 text-paper-2 transition-transform duration-200 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 sm:p-8"
            >
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-citron">{daily.category} · {daily.minutes} min read</p>
                  <h3 className="mt-2 font-display text-[26px] font-semibold leading-tight sm:text-[32px]">{daily.title}</h3>
                  <p className="measure mt-3 text-[15.5px] leading-relaxed text-paper-2/72">{daily.body[0].slice(0, 155)}…</p>
                </div>
                <Pip expression="curious" size={64} still />
              </div>
            </Link>
          </section>

          <section className="mt-9">
            <h2 className="text-[13px] font-medium text-muted">Chosen for your interests</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.filter((k) => k.id !== daily.id).map((k) => (
                <KnowledgeCard key={k.id} item={k} done={state.knowledgeCompleted.includes(k.id)} />
              ))}
            </ul>
          </section>

          <p className="mt-8 rounded-[14px] border border-dashed border-line-strong p-5 text-center text-[14.5px] text-muted">
            That is the end of the list. It does not go on forever, on purpose.
          </p>
        </div>
      )}

      {tab === "browse" && (
        <div className="mt-7">
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="k-search" className="sr-only">Search knowledge</label>
              <input
                id="k-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by topic or idea"
                className="h-11 w-full rounded-[11px] border border-line-strong bg-surface px-3.5 text-[15px] outline-none transition-colors placeholder:text-muted focus:border-ink"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <FilterChip active={!category} onClick={() => setCategory(null)}>All</FilterChip>
            {KNOWLEDGE_CATEGORIES.map((c) => (
              <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</FilterChip>
            ))}
          </div>

          {browse.length ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {browse.map((k) => (
                <KnowledgeCard key={k.id} item={k} done={state.knowledgeCompleted.includes(k.id)} />
              ))}
            </ul>
          ) : (
            <div className="mt-6">
              <EmptyState
                compact
                expression="thinking"
                title="Nothing matches that"
                body="Try a different word, or clear the filters to see everything."
              />
            </div>
          )}
        </div>
      )}

      {tab === "saved" && (
        <div className="mt-7">
          {saved.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((k) => (
                <KnowledgeCard key={k.id} item={k} done={state.knowledgeCompleted.includes(k.id)} />
              ))}
            </ul>
          ) : (
            <EmptyState
              expression="calm"
              title="Save ideas worth returning to"
              body="When something is worth a second read, save it here. Nothing is saved automatically."
            />
          )}
        </div>
      )}
    </main>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium transition-colors ${
        active ? "border-ink bg-ink text-paper-2" : "border-line-strong bg-surface hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

function KnowledgeCard({ item, done }: { item: KnowledgeItem; done: boolean }) {
  return (
    <li>
      <Link
        href={`/app/learn/${item.id}`}
        className="flex h-full flex-col rounded-[16px] border border-line bg-surface p-5 transition-all duration-150 hover:-translate-y-[2px] hover:border-line-strong motion-reduce:hover:translate-y-0"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-medium text-signal">{item.category}</p>
          {done && (
            <span className="grid size-5 place-items-center rounded-full bg-signal text-white" title="Completed">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
        </div>
        <h3 className="mt-2 font-display text-[17.5px] font-semibold leading-snug">{item.title}</h3>
        <p className="mt-2 flex-1 text-[14px] leading-relaxed text-ink-soft">{item.takeaway}</p>
        <p className="tabular mt-3 text-[12.5px] text-muted">{item.minutes} min read</p>
      </Link>
    </li>
  );
}
