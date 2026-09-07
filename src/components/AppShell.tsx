"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "@/components/ui/Icon";
import { Wordmark } from "@/components/Wordmark";
import { Pip } from "@/components/character/Pip";
import { useUserState } from "@/hooks/useUserState";
import { pullState, setSignedIn, startSync } from "@/lib/sync";

const NAV = [
  { href: "/app", icon: "home", label: "Home" },
  { href: "/app/reset", icon: "reset", label: "Reset" },
  { href: "/app/learn", icon: "learn", label: "Learn" },
  { href: "/app/explore", icon: "explore", label: "Explore" },
  { href: "/app/progress", icon: "progress", label: "Progress" },
  { href: "/app/profile", icon: "profile", label: "Profile" },
] as const;

/**
 * Desktop: persistent left rail.
 * Mobile: bottom bar with Reset given deliberate visual priority — it is the
 * one action we want reachable with a thumb in the moment it matters.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state } = useUserState();

  // One place owns the session check: if there is an account, restore the
  // server snapshot on entry and mirror changes from then on.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (cancelled || !data.user) return;
        setSignedIn(true);
        await pullState();
        stop = startSync();
      } catch {
        /* offline: the local copy stays authoritative */
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-dvh w-[236px] shrink-0 flex-col border-r border-line bg-paper-2 px-4 py-6 lg:flex">
        <div className="px-2">
          <Wordmark size={20} href="/app" />
        </div>

        <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[11px] px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  active ? "bg-ink text-paper-2" : "text-ink-soft hover:bg-black/5 hover:text-ink"
                }`}
              >
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-[14px] border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <Pip expression={state.completions.length ? "celebrating" : "calm"} size={44} still />
            <div className="min-w-0">
              <p className="tabular text-[15px] font-medium leading-tight">
                {state.completions.length}
                <span className="ml-1 text-[13px] font-normal text-ink-soft">
                  intentional {state.completions.length === 1 ? "session" : "sessions"}
                </span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-muted">Time you decided on</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/92 px-5 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between">
          <Wordmark size={18} href="/app" />
          <Link
            href="/app/profile"
            aria-label="Profile"
            className="grid size-9 place-items-center rounded-full border border-line-strong bg-surface"
          >
            <NavIcon name="profile" size={18} />
          </Link>
        </div>
      </header>

      <div className="min-w-0 flex-1 pb-[96px] lg:pb-0">{children}</div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-end justify-around px-2 pb-1.5 pt-3">
          {NAV.slice(0, 5).map((item) => {
            const active = isActive(item.href);
            const isReset = item.href === "/app/reset";
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[58px] flex-col items-center justify-end gap-1 rounded-[12px] px-1 pb-1 text-[11.5px] font-medium transition-colors ${
                    isReset
                      ? "text-ink"
                      : active
                        ? "text-ink"
                        : "text-muted"
                  }`}
                >
                  <span
                    className={`grid place-items-center rounded-[11px] transition-all ${
                      isReset
                        ? `size-11 -translate-y-1.5 border ${active ? "border-ink bg-ink text-paper-2" : "border-ink bg-citron text-pine"} shadow-[0_4px_14px_-6px_rgba(17,32,28,0.55)]`
                        : `size-8 ${active ? "bg-ink text-paper-2" : ""}`
                    }`}
                  >
                    <NavIcon name={item.icon} size={isReset ? 22 : 19} />
                  </span>
                  <span className={isReset ? "-mt-1" : ""}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
