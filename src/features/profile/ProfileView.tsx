"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { useUserState } from "@/hooks/useUserState";
import { resetAllData, setPlan, readState } from "@/lib/state";
import { clearLocalAfterSignOut, pushState } from "@/lib/sync";
import { generatePlan } from "@/lib/recommendations/engine";
import { isAnalyticsOptedOut, setAnalyticsOptOut } from "@/lib/analytics";
import { QUESTIONS } from "@/features/onboarding/questions";

export function ProfileView() {
  const { state, hydrated } = useUserState();
  const router = useRouter();
  const [account, setAccount] = useState<{ email: string; plan: string } | null>(null);
  const [optOut, setOptOut] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setOptOut(isAnalyticsOptedOut()), 0);
    void fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => d.user && setAccount({ email: d.user.email, plan: d.user.plan }))
      .catch(() => {});
    return () => clearTimeout(id);
  }, []);

  if (!hydrated) return <div className="p-6"><p className="text-sm text-muted">Loading…</p></div>;

  async function regenerate() {
    setRegenerating(true);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          answers: state.answers,
          completions: state.completions,
          skips: state.skips,
          adjustments: state.adjustments,
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setPlan(data.plan);
    } catch {
      setPlan(generatePlan(state.answers, { completions: state.completions, skips: state.skips }));
    }
    setRegenerating(false);
    router.push("/app");
  }

  async function syncToAccount() {
    setSyncMsg("");
    const ok = await pushState(readState());
    setSyncMsg(ok ? "Saved to your account." : "Could not save. Try signing in again.");
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(readState(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "unrot-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const answerRows = QUESTIONS.map((q) => {
    const v = state.answers[q.key];
    const text = Array.isArray(v)
      ? v.join(", ")
      : q.key === "freeTimeMinutes" && v
        ? `${v} minutes`
        : v
          ? String(v)
          : "—";
    return { key: q.key as string, title: q.title, text: text || "—" };
  });

  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-7 sm:py-10">
      <h1 className="font-display text-[28px] font-semibold sm:text-[34px]">Profile</h1>

      {state.profile ? (
        <section className="mt-6 rounded-[18px] border border-line bg-surface p-6">
          <div className="flex items-start gap-4">
            <Pip expression="calm" size={62} still />
            <div className="min-w-0">
              <h2 className="font-display text-[22px] font-semibold">{state.profile.title}</h2>
              <p className="measure mt-2 text-[15.5px] leading-relaxed text-ink-soft">{state.profile.summary}</p>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{state.profile.strategy}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-6 rounded-[18px] border border-dashed border-line-strong p-6 text-center">
          <p className="text-[15.5px] text-ink-soft">You have not taken the assessment yet.</p>
          <ButtonLink href="/assessment" className="mt-4">Build my plan</ButtonLink>
        </section>
      )}

      {/* Account */}
      <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
        <h2 className="font-display text-[18px] font-semibold">Account</h2>
        {account ? (
          <>
            <p className="mt-2 text-[15px] text-ink-soft">
              Signed in as <strong className="font-medium text-ink">{account.email}</strong> · {account.plan} plan
            </p>
            <p className="measure mt-1.5 text-[14px] text-muted">
              Your plan and progress save automatically to this account.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void syncToAccount()}>Save my plan now</Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  // Flush first so nothing earned in this session is lost,
                  // then clear the browser copy — this may be a shared device.
                  await pushState(readState());
                  await fetch("/api/auth/logout", { method: "POST" });
                  clearLocalAfterSignOut();
                  setAccount(null);
                  router.push("/");
                }}
              >
                Sign out
              </Button>
            </div>
            {syncMsg && <p className="mt-3 text-[14px] text-muted" role="status">{syncMsg}</p>}
          </>
        ) : (
          <>
            <p className="measure mt-2 text-[15px] leading-relaxed text-ink-soft">
              You are using UNROT without an account. Everything works, and it all lives in this browser only. An
              account exists purely so your plan survives a new device or a cleared cache.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <ButtonLink href="/signup" variant="secondary">Create an account</ButtonLink>
              <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
            </div>
          </>
        )}
      </section>

      {/* Plan controls */}
      <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
        <h2 className="font-display text-[18px] font-semibold">Your plan</h2>
        <p className="measure mt-2 text-[15px] leading-relaxed text-ink-soft">
          Regenerating uses your current answers plus everything you have completed and skipped since.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button onClick={() => void regenerate()} loading={regenerating}>Regenerate my week</Button>
          <ButtonLink href="/assessment" variant="secondary">Retake the assessment</ButtonLink>
        </div>
      </section>

      {/* Answers */}
      <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
        <h2 className="font-display text-[18px] font-semibold">What you told us</h2>
        <dl className="mt-4 divide-y divide-line">
          {answerRows.map((r) => (
            <div key={r.key} className="py-3">
              <dt className="text-[13.5px] text-muted">{r.title}</dt>
              <dd className="mt-0.5 text-[15px] leading-relaxed">{r.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Privacy */}
      <section className="mt-4 rounded-[18px] border border-line bg-surface p-6">
        <h2 className="font-display text-[18px] font-semibold">Privacy and your data</h2>

        <div className="mt-4 flex items-start gap-3">
          <input
            id="optout"
            type="checkbox"
            checked={optOut}
            onChange={(e) => {
              setOptOut(e.target.checked);
              setAnalyticsOptOut(e.target.checked);
            }}
            className="mt-1 size-[18px] accent-[#1F3FD8]"
          />
          <label htmlFor="optout" className="text-[15px] leading-relaxed">
            Turn off usage analytics
            <span className="block text-[13.5px] text-muted">
              We only ever record event names like &ldquo;activity_completed&rdquo; — never your answers, notes, or content.
            </span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={exportData}>Download my data</Button>
          {!confirming ? (
            <Button variant="danger" onClick={() => setConfirming(true)}>Delete everything</Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-clay/40 bg-clay/5 p-3">
              <p className="text-[14.5px]">Delete all answers, plans and history? This cannot be undone.</p>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  resetAllData();
                  router.push("/");
                }}
              >
                Yes, delete
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
            </div>
          )}
        </div>
      </section>

      <p className="mt-6 text-[13px] leading-relaxed text-muted">
        UNROT provides general educational content and routine suggestions. It does not diagnose or treat any condition.
        If something in your life feels heavier than a routine can fix, please talk to someone you trust or a qualified
        professional.
      </p>
    </main>
  );
}
