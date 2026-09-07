import Link from "next/link";

/** The UNROT wordmark: the O carries a small attention dot, echoing Pip's antenna. */
export function Wordmark({
  size = 20,
  href = "/",
  className = "",
}: {
  size?: number;
  href?: string | null;
  className?: string;
}) {
  const content = (
    <span
      className={`inline-flex items-baseline gap-[1px] font-display font-semibold tracking-[-0.045em] ${className}`}
      style={{ fontSize: size }}
    >
      <span>UNR</span>
      <span className="relative inline-block">
        O
        <span
          aria-hidden
          className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal"
          style={{ width: size * 0.17, height: size * 0.17 }}
        />
      </span>
      <span>T</span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex rounded-md" aria-label="UNROT home">
      {content}
    </Link>
  );
}
