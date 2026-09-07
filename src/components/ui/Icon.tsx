import type { ActivityKind } from "@/types";

/**
 * Custom activity glyphs.
 * Emoji is deliberately not used as interface iconography anywhere in UNROT.
 * These are drawn on a shared 24-grid with a 1.7 stroke so they sit together.
 */

export interface KindIconProps {
  kind: ActivityKind;
  size?: number;
  className?: string;
}

const PATHS: Record<ActivityKind, React.ReactNode> = {
  learn: (
    <>
      <path d="M12 4.5 3.5 8.5 12 12.5l8.5-4z" />
      <path d="M6.8 10.4v4.9c0 1.4 2.4 2.6 5.2 2.6s5.2-1.2 5.2-2.6v-4.9" />
      <path d="M20.5 8.5v5.2" />
    </>
  ),
  build: (
    <>
      <path d="M14.3 6.4a3.6 3.6 0 0 0 4.7 4.7l-6.4 6.4a2.3 2.3 0 0 1-3.3-3.3z" />
      <path d="M6.2 17.8h.01" />
      <path d="M17.2 3.6 20.4 6.8" />
    </>
  ),
  create: (
    <>
      <path d="M4.5 19.5 8 18.2l9.4-9.4a2.1 2.1 0 0 0-3-3L5 15.2z" />
      <path d="M14.4 5.9 18 9.5" />
      <path d="M4.5 19.5 5 15.2" />
    </>
  ),
  move: (
    <>
      <circle cx="14.6" cy="5.2" r="1.9" />
      <path d="M8 20.5l2.9-4.6 2.2-2.1-1-4.1-3.6 2v3" />
      <path d="M13.1 13.8l3 2.2 1.4 4.5" />
    </>
  ),
  read: (
    <>
      <path d="M12 6.6C10.4 5.3 8.4 4.7 5.5 4.9v12c2.9-.2 4.9.4 6.5 1.7 1.6-1.3 3.6-1.9 6.5-1.7v-12c-2.9-.2-4.9.4-6.5 1.7z" />
      <path d="M12 6.6v12" />
    </>
  ),
  reflect: (
    <>
      <path d="M12 4.2a5.6 5.6 0 0 0-3.3 10.1c.5.4.8 1 .8 1.6v.6h5v-.6c0-.6.3-1.2.8-1.6A5.6 5.6 0 0 0 12 4.2z" />
      <path d="M10 19.3h4" />
    </>
  ),
  connect: (
    <>
      <circle cx="8.6" cy="8.4" r="2.6" />
      <circle cx="16" cy="12.4" r="2.2" />
      <path d="M4.3 19.2c.4-2.6 2.2-4.2 4.3-4.2 1.3 0 2.5.6 3.3 1.6" />
      <path d="M12.7 19.6c.4-1.9 1.7-3 3.3-3s2.9 1.1 3.3 3" />
    </>
  ),
  outdoors: (
    <>
      <path d="M12 3.8 5.4 15h13.2z" />
      <path d="M12 9.4 8.6 15" />
      <path d="M12 15v5.1" />
      <path d="M8.4 20.2h7.2" />
    </>
  ),
  focus: (
    <>
      <circle cx="12" cy="12" r="7.6" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="12" cy="12" r="0.6" fill="currentColor" />
    </>
  ),
};

export const KIND_LABEL: Record<ActivityKind, string> = {
  learn: "Learn",
  build: "Build",
  create: "Create",
  move: "Move",
  read: "Read",
  reflect: "Reflect",
  connect: "Connect",
  outdoors: "Outdoors",
  focus: "Focus",
};

export function KindIcon({ kind, size = 20, className = "" }: KindIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[kind]}
    </svg>
  );
}

/** Small marks used in navigation. */
export function NavIcon({ name, size = 21 }: { name: string; size?: number }) {
  const shapes: Record<string, React.ReactNode> = {
    home: (
      <>
        <path d="M4 10.6 12 4l8 6.6" />
        <path d="M6.3 9.6V20h11.4V9.6" />
        <path d="M10 20v-5h4v5" />
      </>
    ),
    reset: (
      <>
        <path d="M20 12a8 8 0 1 1-2.6-5.9" />
        <path d="M20 4.4V9h-4.6" />
        <circle cx="12" cy="12" r="2.3" />
      </>
    ),
    learn: PATHS.learn,
    explore: (
      <>
        <circle cx="12" cy="12" r="8.2" />
        <path d="M15.2 8.8 13.4 13.4 8.8 15.2l1.8-4.6z" />
      </>
    ),
    progress: (
      <>
        <path d="M4 19.4h16" />
        <path d="M7.2 19.4v-6.2" />
        <path d="M12 19.4V6.6" />
        <path d="M16.8 19.4v-9.3" />
      </>
    ),
    profile: (
      <>
        <circle cx="12" cy="8.6" r="3.5" />
        <path d="M5 19.6c.7-3.6 3.4-5.6 7-5.6s6.3 2 7 5.6" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {shapes[name]}
    </svg>
  );
}
