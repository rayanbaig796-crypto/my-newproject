"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { useUserState } from "@/hooks/useUserState";
import { recommendCommunities, recommendHobbies } from "@/lib/recommendations/engine";
import { ACTIVITIES } from "@/content/activities";
import { KindIcon } from "@/components/ui/Icon";
import { addCompletion } from "@/lib/state";
import { track } from "@/lib/analytics";

type Tab = "hobbies" | "activities" | "people";

export function ExploreView() {
  const { state, hydrated } = useUserState();
  const [tab, setTab] = useState<Tab>("hobbies");
  const [areaShared, setAreaShared] = useState(false);
  const [area, setArea] = useState("");

  // Age-appropriate filtering without ever asking for a date of birth.
  const isMinor = state.answers.lifeStage === "school";

  const hobbies = useMemo(() => recommendHobbies(state.answers, 8), [state.answers]);
  const communities = useMemo(
    () => recommendCommunities(state.answers, isMinor, 12),
    [state.answers, isMinor],
  );
  const activities = useMemo(() => {
    const interests = state.answers.interests;
    return [...ACTIVITIES]
      .sort((a, b) => {
        const sa = (a.interests ?? []).filter((i) => interests.includes(i)).length;
        const sb = (b.interests ?? []).filter((i) => interests.includes(i)).length;
        return sb - sa;
      })
      .slice(0, 12);
  }, [state.answers]);

  if (!hydrated) return <div className="p-6"><p className="text-sm text-muted">Loading…</p></div>;

  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-7 sm:py-10">
      <h1 className="font-display text-[28px] font-semibold sm:text-[34px]">Explore</h1>
      <p className="measure mt-1.5 text-[15px] text-ink-soft">
        Things to try, hobbies worth starting, and places where people who share your interests already meet.
      </p>

      <div role="tablist" aria-label="Explore views" className="mt-6 flex gap-1.5 border-b border-line">
        {([["hobbies", "Hobbies"], ["activities", "Activities"], ["people", "Find your people"]] as [Tab, string][]).map(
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

      {tab === "hobbies" && (
        <ul className="mt-7 grid gap-3 sm:grid-cols-2">
          {hobbies.map((h) => (
            <li key={h.id} className="rounded-[16px] border border-line bg-surface p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[18px] font-semibold">{h.name}</h2>
                <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[12px] font-medium text-muted">
                  {h.startCost === "free" ? "Free to start" : h.startCost === "low" ? "Low cost" : "Some kit needed"}
                </span>
              </div>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">{h.blurb}</p>
              <p className="mt-3 rounded-[11px] bg-signal-soft px-3.5 py-2.5 text-[14px] leading-relaxed text-ink">
                <span className="font-medium">First step: </span>{h.firstStep}
              </p>
            </li>
          ))}
        </ul>
      )}

      {tab === "activities" && (
        <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((a) => (
            <li key={a.id} className="flex flex-col rounded-[16px] border border-line bg-surface p-5">
              <span className="grid size-9 place-items-center rounded-[10px] bg-signal-soft text-signal">
                <KindIcon kind={a.kind} size={18} />
              </span>
              <h2 className="mt-3 text-[16px] font-medium leading-snug">{a.title}</h2>
              <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-ink-soft">{a.detail}</p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="tabular text-[13px] text-muted">{a.minMinutes}–{a.maxMinutes} min</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    addCompletion({ itemId: `${a.id}-explore-${Date.now()}`, kind: a.kind, title: a.title, minutes: a.minMinutes, origin: "plan" });
                    track("activity_completed", { kind: a.kind, minutes: a.minMinutes });
                  }}
                >
                  I did this
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "people" && (
        <div className="mt-7">
          <div className="rounded-[16px] border border-line bg-paper-2 p-5">
            <div className="flex items-start gap-4">
              <Pip expression="encouraging" size={52} still />
              <div className="min-w-0">
                <h2 className="font-display text-[17px] font-semibold">How this works</h2>
                <p className="measure mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">
                  UNROT has no messaging and no member directory. These are categories of established, public places
                  where people meet. You search for them yourself, locally, on your own terms.
                </p>
                {isMinor && (
                  <p className="mt-3 rounded-[11px] border border-line-strong bg-surface px-3.5 py-2.5 text-[14px] leading-relaxed">
                    <span className="font-medium">Because you said you&rsquo;re at school: </span>
                    this list only shows established, public, supervised settings. Tell a parent, guardian or teacher
                    before going somewhere new, and never arrange to meet someone privately.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[16px] border border-line bg-surface p-5">
            <h2 className="font-display text-[16px] font-semibold">Looking for something local?</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
              We never detect your location. If you want area-specific wording, type a town or district — it stays in
              this browser and is not sent to us.
            </p>
            {!areaShared ? (
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="area" className="sr-only">Your town or district</label>
                  <input
                    id="area"
                    type="text"
                    value={area}
                    maxLength={60}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Leeds, or your district"
                    className="h-11 w-full rounded-[11px] border border-line-strong bg-paper-2 px-3.5 text-[15px] outline-none focus:border-ink"
                  />
                </div>
                <Button variant="secondary" onClick={() => setAreaShared(Boolean(area.trim()))} disabled={!area.trim()}>
                  Use this area
                </Button>
              </div>
            ) : (
              <p className="mt-3 flex flex-wrap items-center gap-3 text-[14.5px]">
                <span>Showing search wording for <strong>{area}</strong>.</span>
                <button
                  type="button"
                  onClick={() => { setAreaShared(false); setArea(""); }}
                  className="rounded text-[13.5px] font-medium text-signal underline underline-offset-4"
                >
                  Clear
                </button>
              </p>
            )}
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {communities.map((c) => (
              <li key={c.id} className="rounded-[16px] border border-line bg-surface p-5">
                <h3 className="font-display text-[17px] font-semibold">{c.name}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">{c.description}</p>
                <p className="mt-3 text-[13.5px] text-muted">
                  <span className="font-medium text-ink-soft">Usually found at: </span>{c.where}
                </p>
                {c.note && (
                  <p className="mt-2 rounded-[10px] bg-paper-2 px-3 py-2 text-[13px] leading-relaxed text-ink-soft">{c.note}</p>
                )}
                <p className="mt-3 rounded-[10px] border border-dashed border-line-strong px-3 py-2 text-[13px] text-muted">
                  Search: &ldquo;{c.name.toLowerCase()}{areaShared ? ` ${area}` : " near me"}&rdquo;
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
