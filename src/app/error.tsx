"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pip } from "@/components/character/Pip";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[unrot] render error", error);
  }, [error]);

  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="max-w-md text-center">
        <Pip expression="encouraging" size={86} />
        <h1 className="mt-5 font-display text-[26px] font-semibold">That page didn&rsquo;t load</h1>
        <p className="mt-2.5 text-[16px] leading-relaxed text-ink-soft">
          Something broke on our side, not yours. Your plan and progress are stored locally and are untouched.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button onClick={reset}>Try again</Button>
          <ButtonLink href="/app" variant="secondary">Back to today</ButtonLink>
        </div>
      </div>
    </div>
  );
}
