"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import Link from "next/link";

type Variant = "primary" | "secondary" | "ghost" | "quiet" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 font-medium select-none " +
  "transition-[transform,box-shadow,background-color,border-color,color] duration-150 " +
  "ease-[cubic-bezier(0.22,0.61,0.36,1)] disabled:opacity-55 disabled:pointer-events-none " +
  "active:translate-y-[1px] active:scale-[0.985] motion-reduce:active:translate-y-0 motion-reduce:active:scale-100";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-paper-2 border border-ink " +
    "shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_2px_10px_-4px_rgba(17,32,28,0.5)] " +
    "hover:bg-[#0a1714] hover:-translate-y-[1.5px] hover:shadow-[0_6px_18px_-8px_rgba(17,32,28,0.6)] " +
    "motion-reduce:hover:translate-y-0",
  secondary:
    "bg-surface text-ink border border-line-strong " +
    "hover:border-ink hover:-translate-y-[1.5px] hover:shadow-[0_6px_16px_-10px_rgba(17,32,28,0.45)] " +
    "motion-reduce:hover:translate-y-0",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-[rgba(17,32,28,0.06)]",
  quiet:
    "bg-signal-soft text-signal border border-transparent hover:bg-[#dbe0f8]",
  danger:
    "bg-transparent text-clay border border-clay/40 hover:bg-clay/8",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] rounded-[10px]",
  md: "h-11 px-5 text-[15px] rounded-[12px]",
  lg: "h-[54px] px-7 text-[16px] rounded-[14px]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  success?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, success, fullWidth, className = "", children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-[15px] rounded-full border-2 border-current border-r-transparent animate-spin"
        />
      )}
      {success && !loading && (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: 24, animation: "drawCheck 320ms cubic-bezier(0.22,0.61,0.36,1) both" }}
          />
        </svg>
      )}
      <span className="truncate">{children}</span>
    </button>
  );
});

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </Link>
  );
}
