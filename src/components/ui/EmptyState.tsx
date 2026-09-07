import { Pip, type PipExpression } from "@/components/character/Pip";

/** Every empty state says what to do next, not just that something is missing. */
export function EmptyState({
  title,
  body,
  action,
  expression = "calm",
  compact,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
  expression?: PipExpression;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-[18px] border border-dashed border-line-strong bg-surface/60 text-center ${
        compact ? "p-7" : "p-10"
      }`}
    >
      <Pip expression={expression} size={compact ? 56 : 76} still />
      <h2 className={`mt-3 font-display font-semibold ${compact ? "text-[18px]" : "text-[22px]"}`}>{title}</h2>
      <p className="measure mx-auto mt-2 text-[15px] leading-relaxed text-ink-soft">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
