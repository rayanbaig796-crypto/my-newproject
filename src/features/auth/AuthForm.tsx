"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";
import { Wordmark } from "@/components/Wordmark";
import { readState } from "@/lib/state";
import { pullState, pushState, setSignedIn } from "@/lib/sync";
import { track } from "@/lib/analytics";

const MESSAGES: Record<string, string> = {
  email_in_use: "There is already an account with that email. Try signing in instead.",
  invalid_credentials: "That email and password combination did not match.",
  invalid_request: "Check the email format, and use at least 10 characters for the password.",
  rate_limited: "Too many attempts. Please wait a minute and try again.",
};

export function AuthForm({ mode }: { mode: "signup" | "login" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isSignup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(isSignup ? { email, password, displayName: displayName || undefined } : { email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(MESSAGES[data.error] ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      if (isSignup) track("account_created");

      setSignedIn(true);

      if (isSignup) {
        // A new account adopts whatever this browser already built.
        await pushState(readState());
      } else {
        // Signing in merges the server's history with any local work.
        await pullState();
      }

      router.push("/app");
    } catch {
      setError("Could not reach the server. Your plan still works offline.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* id="main" is the target of the global skip link. */}
      <main id="main" className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <Wordmark size={20} />
          <h1 className="mt-8 font-display text-[30px] font-semibold leading-tight">
            {isSignup ? "Save your plan" : "Welcome back"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
            {isSignup
              ? "An account only exists so your plan survives a new device. No card, no verification loop."
              : "Sign in to pick up your plan where you left it."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            {isSignup && (
              <Field
                id="name"
                label="What should we call you?"
                hint="Optional. Only used to say hello."
                value={displayName}
                onChange={setDisplayName}
                autoComplete="nickname"
              />
            )}
            <Field
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              required
              autoComplete="email"
            />
            <Field
              id="password"
              label="Password"
              type="password"
              hint={isSignup ? "At least 10 characters." : undefined}
              value={password}
              onChange={setPassword}
              required
              autoComplete={isSignup ? "new-password" : "current-password"}
            />

            {error && (
              <p role="alert" className="rounded-[11px] border border-clay/40 bg-clay/5 px-3.5 py-2.5 text-[14px] text-clay">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" fullWidth loading={loading}>
              {isSignup ? "Create account" : "Sign in"}
            </Button>
          </form>

          <p className="mt-5 text-[14.5px] text-muted">
            {isSignup ? "Already have an account? " : "No account yet? "}
            <Link href={isSignup ? "/login" : "/signup"} className="rounded font-medium text-signal underline underline-offset-4">
              {isSignup ? "Sign in" : "Create one"}
            </Link>
          </p>
          <p className="mt-3 text-[14.5px] text-muted">
            <Link href="/app" className="rounded underline underline-offset-4">Continue without an account</Link>
          </p>
        </div>
      </main>

      <aside className="hidden flex-col justify-center border-l border-line bg-paper-2 px-10 lg:flex">
        <div className="mx-auto max-w-sm">
          <Pip expression="encouraging" size={100} />
          <p className="mt-6 font-display text-[24px] font-semibold leading-snug">
            Your plan already works without this.
          </p>
          <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink-soft">
            {[
              "We store your plan and completions, nothing else.",
              "No behavioural data is sold or shared.",
              "Delete everything from your profile in one click.",
              "No notifications, ever. We are not trying to pull you back.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-signal" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Field({
  id, label, value, onChange, type = "text", hint, required, autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium">
        {label}
        {!required && <span className="ml-1.5 font-normal text-muted">optional</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      <input
        id={id}
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-[11px] border border-line-strong bg-surface px-3.5 text-[15px] outline-none transition-colors focus:border-ink"
      />
    </div>
  );
}
