import { ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="max-w-md text-center">
        <Pip expression="thinking" size={86} />
        <h1 className="mt-5 font-display text-[26px] font-semibold">There&rsquo;s nothing here</h1>
        <p className="mt-2.5 text-[16px] leading-relaxed text-ink-soft">
          The page you were after does not exist. No harm done.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <ButtonLink href="/app">Go to today&rsquo;s plan</ButtonLink>
          <ButtonLink href="/" variant="secondary">Home</ButtonLink>
        </div>
      </div>
    </div>
  );
}
