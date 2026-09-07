export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10" role="status" aria-label="Loading">
      <div className="h-8 w-52 rounded-lg bg-line/70" />
      <div className="mt-6 h-28 rounded-[20px] bg-line/50" />
      <div className="mt-4 h-52 rounded-[20px] bg-line/40" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="h-36 rounded-[16px] bg-line/40" />
        <div className="h-36 rounded-[16px] bg-line/40" />
      </div>
      <span className="sr-only">Loading your plan</span>
    </div>
  );
}
