import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { Pip } from "@/components/character/Pip";

export const metadata: Metadata = {
  title: "Safety",
  description: "How UNROT is designed to be safe for teenagers and adults alike.",
};

export default function SafetyPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Wordmark size={19} />
          <Link href="/" className="rounded text-[14px] text-muted transition-colors hover:text-ink">Back to site</Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl px-5 py-12">
        <Pip expression="calm" size={78} />
        <h1 className="mt-5 font-display text-[36px] font-semibold leading-tight sm:text-[44px]">Safety</h1>
        <p className="measure mt-4 text-[17px] leading-relaxed text-ink-soft">
          UNROT is designed to be used by a fourteen-year-old and a seventy-year-old without changing what it is. That
          puts some hard limits on what the product will ever do.
        </p>

        <section className="mt-10">
          <h2 className="font-display text-[22px] font-semibold">What this product will never contain</h2>
          <ul className="mt-4 space-y-3">
            {[
              "Private messaging between users. There is no inbox, no direct contact, and no member directory.",
              "Encouragement to meet anyone privately. Community suggestions are public, established, scheduled settings only.",
              "Precise location collection or sharing.",
              "Requests for a home address, phone number, school, or workplace.",
              "Manipulative engagement mechanics: no streak guilt, no fake urgency, no loot boxes, no infinite feed.",
              "Mental-health diagnosis or any claim to treat a condition.",
            ].map((t) => (
              <li key={t} className="flex gap-3 text-[16px] leading-relaxed text-ink-soft">
                <span aria-hidden className="mt-[10px] size-1.5 shrink-0 rounded-full bg-clay" />
                <span className="measure">{t}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-[22px] font-semibold">If you&rsquo;re under 18</h2>
          <div className="measure mt-3 space-y-3 text-[16px] leading-relaxed text-ink-soft">
            <p>
              Community suggestions are filtered to established, public, supervised settings — libraries, school clubs,
              community centres, organised classes.
            </p>
            <p>
              Tell a parent, guardian or teacher before going somewhere new. Never arrange to meet someone privately,
              and never share your address, school, or full name with someone you met online.
            </p>
            <p>
              If a group, person, or situation makes you uncomfortable, leave and tell an adult you trust. You do not
              need a reason.
            </p>
          </div>
        </section>

        <section className="mt-10 rounded-[16px] border-2 border-ink bg-surface p-6">
          <h2 className="font-display text-[20px] font-semibold">When a routine isn&rsquo;t the right tool</h2>
          <p className="measure mt-3 text-[16px] leading-relaxed text-ink-soft">
            UNROT helps with how you spend free time. It cannot help with depression, anxiety, compulsive behaviour that
            you cannot control, or a crisis — and it will never pretend otherwise.
          </p>
          <p className="measure mt-3 text-[16px] leading-relaxed text-ink-soft">
            If things feel heavier than a plan can fix, please speak to your doctor, a qualified mental-health
            professional, or a local helpline. If you are in immediate danger, contact your local emergency number.
            That is a better use of your time than anything on this site.
          </p>
        </section>
      </main>
    </div>
  );
}
