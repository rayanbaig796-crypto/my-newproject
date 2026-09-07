"use client";

import { useCallback, useSyncExternalStore } from "react";
import { readState, subscribe, emptyState } from "@/lib/state";
import type { UserState } from "@/types";

/**
 * External stores are read with useSyncExternalStore rather than
 * effect-plus-setState: it is tear-free, avoids cascading renders, and gives
 * a correct server snapshot so hydration never mismatches.
 */

function subscribeStore(onChange: () => void) {
  const unsub = subscribe(() => onChange());
  const onCustom = () => onChange();
  window.addEventListener("unrot:state", onCustom);
  return () => {
    unsub();
    window.removeEventListener("unrot:state", onCustom);
  };
}

export function useUserState(): { state: UserState; hydrated: boolean } {
  const state = useSyncExternalStore(subscribeStore, readState, () => emptyState);
  const hydrated = useSyncExternalStore(
    subscribeStore,
    () => true,
    () => false,
  );
  return { state, hydrated };
}

/* --------------------------- reduced motion --------------------------- */

const motionQuery = () =>
  typeof window === "undefined" ? null : window.matchMedia("(prefers-reduced-motion: reduce)");

function subscribeMotion(onChange: () => void) {
  const mq = motionQuery();
  mq?.addEventListener("change", onChange);
  return () => mq?.removeEventListener("change", onChange);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => motionQuery()?.matches ?? false,
    () => false,
  );
}

/* ------------------------------ greeting ------------------------------ */

const noopSubscribe = () => () => {};

/** Server renders the neutral form; the client swaps in the clock-accurate one. */
export function useGreeting(): string {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const h = new Date().getHours();
      return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    },
    () => "Hello",
  );
}

/* ----------------------------- local draft ----------------------------- */

export function useLocalDraft<T extends object>(key: string, initial: T) {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );

  let value = initial;
  if (raw) {
    try {
      value = { ...initial, ...(JSON.parse(raw) as Partial<T>) };
    } catch {
      value = initial;
    }
  }

  const update = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* quota or private mode */
      }
    },
    [key],
  );

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }, [key]);

  return { value, update, clear };
}
