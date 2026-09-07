import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What UNROT collects, what it does not, and how to delete everything.",
};

const SECTIONS: [string, string[]][] = [
  ["What we collect", [
    "Your assessment answers, generated plan, and which activities you marked complete. By default these are stored in your browser's local storage and never leave your device.",
    "If you create an account: your email address, a hashed password, and a copy of the above so it survives a new device.",
    "Anonymous event counts such as \"activity_completed\", used to understand whether the product works. These carry no free text, no answers, and no content you wrote.",
  ]],
  ["What we do not collect", [
    "Precise location. We never request geolocation. If you type a town on the Explore page, it stays in your browser.",
    "Health or mental-health information. We do not ask about diagnoses, medication, or clinical history, and we do not infer them.",
    "Contacts, browsing history outside this site, or anything from other apps.",
    "Your written reflections. Notes you type while reading are held in the page and are not transmitted.",
  ]],
  ["What we never do", [
    "We do not sell personal or behavioural data, and we do not share it with advertisers.",
    "There is no third-party advertising or cross-site tracking in this product.",
    "We do not publish your activity. There is no public profile and no social feed.",
    "We do not send engagement notifications designed to pull you back.",
  ]],
  ["AI processing", [
    "If an AI provider is configured, your assessment answers and completion counts may be sent to that provider to generate wording for your profile, plan, resets and reviews. Your email address is never included.",
    "If no provider is configured, or the provider fails, everything is generated locally by a deterministic engine and no data leaves the server.",
    "Content you write is treated strictly as data, never as instructions to the model.",
  ]],
  ["Your controls", [
    "Download everything we hold about you as JSON from the profile page.",
    "Delete everything from the profile page. It takes one click, needs no email confirmation, and is immediate.",
    "Turn off analytics entirely from the same page.",
    "Use the whole product without ever creating an account.",
  ]],
  ["Younger users", [
    "UNROT contains no private messaging, no member directory, and no way for one user to contact another.",
    "Where someone indicates they are at school, community suggestions are limited to established, public, supervised settings, with a prompt to involve a parent, guardian or teacher.",
    "We do not ask for a home address, phone number, school name, or precise location.",
  ]],
];

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Wordmark size={19} />
          <Link href="/" className="rounded text-[14px] text-muted transition-colors hover:text-ink">Back to site</Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="font-display text-[36px] font-semibold leading-tight sm:text-[44px]">Privacy, in plain words</h1>
        <p className="measure mt-4 text-[17px] leading-relaxed text-ink-soft">
          UNROT&rsquo;s entire premise is helping you spend less time on screens. A business model built on harvesting
          your attention data would contradict that. Here is exactly what happens to your information.
        </p>

        <div className="mt-10 space-y-9">
          {SECTIONS.map(([title, paras]) => (
            <section key={title}>
              <h2 className="font-display text-[22px] font-semibold">{title}</h2>
              <ul className="mt-3 space-y-3">
                {paras.map((p) => (
                  <li key={p} className="flex gap-3 text-[16px] leading-relaxed text-ink-soft">
                    <span aria-hidden className="mt-[10px] size-1.5 shrink-0 rounded-full bg-signal" />
                    <span className="measure">{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-12 rounded-[14px] border border-line bg-surface p-5 text-[14.5px] leading-relaxed text-muted">
          This is an MVP built as a working prototype. Before any public launch this document would be reviewed against
          the GDPR, UK GDPR, COPPA and the relevant local requirements for the markets it operates in.
        </p>
      </main>
    </div>
  );
}
