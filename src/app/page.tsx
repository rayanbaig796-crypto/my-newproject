import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/Wordmark";
import { HeroDemo } from "@/features/marketing/HeroDemo";
import { KindIcon } from "@/components/ui/Icon";
import { Pip } from "@/components/character/Pip";
import { KNOWLEDGE } from "@/content/knowledge";
import { COMMUNITIES } from "@/content/activities";
import { FaqList } from "@/features/marketing/FaqList";

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />

      <main id="main">
        <Hero />
        <ProblemSection />
        <HowItWorks />
        <ExamplePlan />
        <KnowledgeSection />
        <CommunitySection />
        <AdaptationSection />
        <PrivacySection />
        <PricingSection />
        <FaqSection />
        <FinalCta />
      </main>

      <SiteFooter />
    </div>
  );
}

/* ------------------------------- chrome ------------------------------- */

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Wordmark size={21} />
        <nav aria-label="Main" className="hidden items-center gap-7 text-[14.5px] text-ink-soft md:flex">
          <a href="#how" className="rounded transition-colors hover:text-ink">How it works</a>
          <a href="#plan" className="rounded transition-colors hover:text-ink">Example plan</a>
          <a href="#knowledge" className="rounded transition-colors hover:text-ink">Knowledge</a>
          <a href="#pricing" className="rounded transition-colors hover:text-ink">Pricing</a>
        </nav>
        <div className="flex items-center gap-2.5">
          <Link
            href="/login"
            className="hidden rounded-lg px-3 py-2 text-[14.5px] font-medium text-ink-soft transition-colors hover:text-ink sm:inline-flex"
          >
            Sign in
          </Link>
          <ButtonLink href="/assessment" size="sm">Build my plan</ButtonLink>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark size={19} />
          <p className="measure mt-3 text-[13.5px] leading-relaxed text-muted">
            Turn wasted time into a better life. We measure our success in things you did away from this screen.
          </p>
        </div>
        <FooterCol title="Product" links={[["Build my plan", "/assessment"], ["Reset", "/app/reset"], ["Knowledge", "/app/learn"], ["Pricing", "/#pricing"]]} />
        <FooterCol title="Account" links={[["Sign in", "/login"], ["Create account", "/signup"], ["Your data", "/app/profile"]]} />
        <FooterCol title="Trust" links={[["Privacy", "/privacy"], ["Safety", "/safety"], ["How it works", "/#how"]]} />
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-5 text-[12.5px] text-muted">
          UNROT is a working-name MVP. It offers general educational content and routine suggestions. It is not medical,
          psychological, or financial advice, and it does not diagnose anything.
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="font-display text-[14.5px] font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} className="rounded text-[13.5px] text-muted transition-colors hover:text-ink">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------- hero -------------------------------- */

function Hero() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-[1.02fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <h1 className="font-display text-[38px] font-semibold leading-[1.03] tracking-[-0.03em] sm:text-[52px] lg:text-[58px]">
            What if your free time actually moved your life forward?
          </h1>
          <p className="measure mt-6 text-[17px] leading-relaxed text-ink-soft">
            UNROT learns how you spend your time, what you care about, and what you want to improve — then gives you
            something better to do.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/assessment" size="lg">Build my plan</ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">See how it works</ButtonLink>
          </div>

          <p className="mt-5 text-[13.5px] text-muted">
            Around three minutes. No account needed to see your plan.
          </p>
        </div>

        <HeroDemo />
      </div>
    </section>
  );
}

/* ------------------------------ problem ------------------------------ */

function ProblemSection() {
  return (
    <section className="border-b border-line bg-paper-2">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <h2 className="font-display text-[30px] font-semibold leading-[1.1] sm:text-[38px]">
            Don&rsquo;t just stop scrolling.
            <span className="block text-muted">Replace it with something better.</span>
          </h2>
          <div className="space-y-5">
            <p className="measure text-[16.5px] leading-relaxed text-ink-soft">
              Blocking apps remove the option and leave the gap. The gap is the actual problem: at 9pm with forty
              free minutes and no decision made, whatever is closest wins.
            </p>
            <p className="measure text-[16.5px] leading-relaxed text-ink-soft">
              So UNROT does not police your time. It answers the question you are actually asking in that moment —
              <em className="not-italic font-medium text-ink"> then what should I do instead?</em> — with
              something specific, something that fits the minutes you have, and something you chose the shape of.
            </p>
            <div className="grid gap-3 pt-2 sm:grid-cols-3">
              <Contrast label="Blockers" value="Remove the option" />
              <Contrast label="Feeds" value="Fill the gap for you" />
              <Contrast label="UNROT" value="Hand you the decision" accent />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Contrast({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      className={`rounded-[13px] border p-4 ${
        accent
          ? "border-ink bg-ink text-paper-2"
          : "border-line bg-surface"
      }`}
    >
      <p className={`text-[13px] font-medium ${accent ? "text-citron" : "text-muted"}`}>{label}</p>
      <p className="mt-1 text-[15px] font-medium leading-snug">{value}</p>
    </div>
  );
}

/* ---------------------------- how it works ---------------------------- */

const STEPS = [
  { n: 1, title: "Assess", body: "Ten conversational questions about your time, interests, and what gets in the way. Two to four minutes." },
  { n: 2, title: "Understand", body: "You get a plain-language read on your pattern: what you already do well, and where time actually leaks." },
  { n: 3, title: "Plan", body: "A realistic seven-day plan built around the minutes you said you had. It never fills your whole evening." },
  { n: 4, title: "Act", body: "Three to five things a day, each with a duration and a reason. Or hit Reset when you were about to scroll." },
  { n: 5, title: "Reflect", body: "One short weekly review. What you did, what you skipped, what is emerging." },
  { n: 6, title: "Adapt", body: "The plan follows your behaviour. Skip movement three times and it stops asking." },
];

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">The loop</h2>
        <p className="measure mt-3 text-[16px] text-ink-soft">
          Six steps that repeat weekly. It is a genuine sequence, so it is numbered.
        </p>

        <ol className="mt-9 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="bg-surface p-6">
              <span className="tabular font-display text-[13px] font-semibold text-signal">
                {String(s.n).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-display text-[19px] font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------- example plan --------------------------- */

const EXAMPLE_DAY = [
  { kind: "learn" as const, title: "Learn one idea properly", minutes: 8, why: "You asked for more learning and said you lose time when bored." },
  { kind: "build" as const, title: "One small coding exercise", minutes: 20, why: "You picked coding and technology as interests." },
  { kind: "reflect" as const, title: "Write down one thing you learned", minutes: 5, why: "A short close so the day's effort is not lost." },
  { kind: "outdoors" as const, title: "Walk without headphones", minutes: 10, why: "Optional. Skipping this costs you nothing.", optional: true },
];

function ExamplePlan() {
  return (
    <section id="plan" className="scroll-mt-20 border-b border-line bg-paper-2">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">A real day, not a productivity fantasy</h2>
          <p className="measure mt-4 text-[16px] leading-relaxed text-ink-soft">
            This is an actual generated day for someone who said they had about forty-five minutes, liked building
            things, and tended to lose evenings to short-form video.
          </p>
          <ul className="mt-6 space-y-2.5 text-[15px] text-ink-soft">
            {[
              "Three to five items maximum, never a full schedule",
              "Every item carries the reason it was chosen",
              "Optional items are labelled, and skipping costs nothing",
              "Total planned time stays under what you said you had",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-signal" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[20px] border border-line-strong bg-surface p-5 shadow-[0_20px_50px_-40px_rgba(17,32,28,0.6)] sm:p-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-[20px] font-semibold">Tuesday</h3>
            <span className="tabular text-[13px] text-muted">33 min planned · 45 free</span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {EXAMPLE_DAY.map((item) => (
              <li
                key={item.title}
                className={`rounded-[14px] border p-4 ${
                  item.optional ? "border-dashed border-line-strong bg-transparent" : "border-line bg-paper-2"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] bg-signal-soft text-signal">
                    <KindIcon kind={item.kind} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[15.5px] font-medium leading-snug">{item.title}</p>
                      <span className="tabular shrink-0 text-[13px] text-muted">{item.minutes} min</span>
                    </div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{item.why}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------- knowledge ---------------------------- */

function KnowledgeSection() {
  const sample = KNOWLEDGE.slice(0, 3);
  return (
    <section id="knowledge" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">Learn something, then leave</h2>
            <p className="measure mt-3 text-[16px] text-ink-soft">
              {KNOWLEDGE.length} short original pieces across fourteen categories. Each one ends with a takeaway, a
              question, and one action. There is no infinite scroll, because finishing is the point.
            </p>
          </div>
        </div>

        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {sample.map((k, i) => (
            <article
              key={k.id}
              className={`flex flex-col rounded-[16px] border p-5 ${
                i === 0
                  ? "border-ink bg-ink text-paper-2 md:row-span-1"
                  : "border-line bg-surface"
              }`}
            >
              <p className={`text-[12.5px] font-medium ${i === 0 ? "text-citron" : "text-signal"}`}>
                {k.category} · {k.minutes} min
              </p>
              <h3 className="mt-2 font-display text-[19px] font-semibold leading-snug">{k.title}</h3>
              <p className={`mt-2.5 flex-1 text-[14.5px] leading-relaxed ${i === 0 ? "text-paper-2/78" : "text-ink-soft"}`}>
                {k.body[0].slice(0, 132)}…
              </p>
              <p className={`mt-4 border-t pt-3 text-[13.5px] leading-relaxed ${i === 0 ? "border-white/15 text-paper-2/70" : "border-line text-muted"}`}>
                <span className="font-medium">Try it: </span>{k.action}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------- community ---------------------------- */

function CommunitySection() {
  return (
    <section className="border-b border-line bg-paper-2">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <div>
          <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">Find your people</h2>
          <p className="measure mt-4 text-[16px] leading-relaxed text-ink-soft">
            UNROT is not a social network and never will be. What it does is point you at established, public places
            where people with your interests already meet — then get out of the way.
          </p>
          <p className="measure mt-4 rounded-[13px] border border-line-strong bg-surface p-4 text-[14px] leading-relaxed text-ink-soft">
            <span className="font-medium text-ink">On safety: </span>
            there is no private messaging here, we never publish your activity, and we never ask for your address.
            Suggestions for younger users are filtered to established, public, guardian-visible settings.
          </p>
        </div>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {COMMUNITIES.slice(0, 8).map((c) => (
            <li key={c.id} className="rounded-[13px] border border-line bg-surface p-4">
              <p className="text-[15px] font-medium">{c.name}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{c.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------- adaptation --------------------------- */

function AdaptationSection() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">It learns what you actually do</h2>
            <p className="measure mt-4 text-[16px] leading-relaxed text-ink-soft">
              Every completion and every skip is a signal. Finish reading and building all week and those move to the
              centre of your plan. Skip the movement items three times and UNROT stops asking, rather than nagging.
            </p>
            <div className="mt-6 rounded-[16px] border border-line bg-surface p-5">
              <div className="flex items-start gap-3.5">
                <Pip expression="encouraging" size={54} still />
                <div>
                  <p className="text-[15px] leading-relaxed">
                    &ldquo;You consistently choose learning and building. Let&rsquo;s keep those central and stop
                    suggesting the ones you keep passing on.&rdquo;
                  </p>
                  <p className="mt-2 text-[13px] text-muted">
                    Missed yesterday? No problem. Start today. There is no streak to punish you with.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line">
            {[
              ["Consistency", "How often you did what you planned"],
              ["Variety", "Whether you are exploring different kinds"],
              ["Learning", "Modules finished, not opened"],
              ["Action", "How often learning became doing"],
            ].map(([term, desc]) => (
              <div key={term} className="bg-surface p-5">
                <dt className="font-display text-[16px] font-semibold">{term}</dt>
                <dd className="mt-1 text-[13.5px] leading-relaxed text-muted">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- privacy ----------------------------- */

function PrivacySection() {
  return (
    <section className="border-b border-line bg-ink text-paper-2">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">Privacy, plainly</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Your plan is yours", "Onboarding runs entirely in your browser. Nothing leaves your device until you choose to create an account."],
            ["No behavioural data sales", "We do not sell personal data, and there is no third-party ad tracking in this product."],
            ["No precise location", "Community suggestions are categories. Local search only happens if you explicitly ask and choose an area."],
            ["Delete it all, instantly", "One button in your profile wipes every answer, plan and completion. No retention period, no email required."],
          ].map(([title, body]) => (
            <div key={title}>
              <h3 className="font-display text-[17px] font-semibold text-citron">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-paper-2/72">{body}</p>
            </div>
          ))}
        </div>
        <Link href="/privacy" className="mt-8 inline-flex rounded-lg border border-white/25 px-4 py-2.5 text-[14.5px] font-medium transition-colors hover:border-white/60">
          Read the full privacy note
        </Link>
      </div>
    </section>
  );
}

/* ----------------------------- pricing ----------------------------- */

function PricingSection() {
  return (
    <section id="pricing" className="scroll-mt-20 border-b border-line">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">Pricing</h2>
        <p className="measure mt-3 text-[16px] text-ink-soft">
          We make money by personalising better, not by keeping you here longer. No countdown timers, no fake scarcity,
          cancel whenever.
        </p>

        <div className="mt-9 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[18px] border border-line bg-surface p-7">
            <h3 className="font-display text-[22px] font-semibold">Free</h3>
            <p className="mt-1.5 text-[14.5px] text-muted">Everything you need to find out whether this works for you.</p>
            <p className="mt-5 font-display text-[38px] font-semibold leading-none">£0</p>
            <ul className="mt-6 space-y-2.5 text-[14.5px] text-ink-soft">
              {["Full assessment and profile", "Your first personalised 7-day plan", "Daily activities and the Reset button", "Core knowledge library", "Basic progress"].map((f) => (
                <li key={f} className="flex gap-2.5"><Tick />{f}</li>
              ))}
            </ul>
            <ButtonLink href="/assessment" variant="secondary" size="md" className="mt-7 w-full">Build my plan</ButtonLink>
          </div>

          <div className="rounded-[18px] border-2 border-ink bg-surface p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[22px] font-semibold">Pro</h3>
              <span className="rounded-full bg-citron px-2.5 py-1 text-[12px] font-medium text-pine">Planned</span>
            </div>
            <p className="mt-1.5 text-[14.5px] text-muted">For people who want the plan to keep evolving with them.</p>
            <p className="mt-5 font-display text-[38px] font-semibold leading-none">
              £6<span className="text-[16px] font-medium text-muted"> /month</span>
            </p>
            <ul className="mt-6 space-y-2.5 text-[14.5px] text-ink-soft">
              {["Unlimited AI personalisation and regeneration", "Weekly adaptive routines from your real behaviour", "Deeper progress insight and pattern history", "Expanded knowledge library and custom goals", "Advanced weekly reviews"].map((f) => (
                <li key={f} className="flex gap-2.5"><Tick />{f}</li>
              ))}
            </ul>
            <ButtonLink href="/assessment" size="md" className="mt-7 w-full">Start free, upgrade later</ButtonLink>
            <p className="mt-3 text-[12.5px] text-muted">
              Payments are not enabled in this MVP. The billing architecture is in place; no card is ever requested.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tick() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" className="mt-[3px] shrink-0 text-signal">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------- faq -------------------------------- */

const FAQS: [string, string][] = [
  ["Is this just another app to check?", "It is designed not to be. There is no feed, no notifications badge, and no reward for opening it repeatedly. A good day on UNROT is one where you open it, get your plan, and close it for two hours."],
  ["Does it work without an AI key?", "Yes, completely. A deterministic recommendation engine generates your profile, plan, resets and reviews from your answers. An AI key adds nuance to the wording and the sequencing; it is never a single point of failure."],
  ["Do I need an account?", "No. The assessment, your profile and your first plan all run in your browser. An account only exists so your plan survives a new device."],
  ["Will it tell me I am addicted?", "No. UNROT does not diagnose anything and does not use that language. It describes patterns in your time and offers alternatives."],
  ["Is it suitable for a 14-year-old?", "The product is written for teenagers through to older adults. For younger users there is no private messaging, no location sharing, and community suggestions are restricted to established public settings."],
  ["What happens to my data if I stop using it?", "Delete everything from your profile page at any time, with no email or confirmation loop. Local data is removed immediately and any stored account snapshot goes with it."],
];

function FaqSection() {
  return (
    <section className="border-b border-line bg-paper-2">
      <div className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="font-display text-[30px] font-semibold sm:text-[36px]">Questions</h2>
        <FaqList items={FAQS} />
      </div>
    </section>
  );
}

/* ------------------------------ final cta ------------------------------ */

function FinalCta() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 py-20 text-center">
        <Pip expression="curious" size={92} title="Pip" />
        <h2 className="mt-6 font-display text-[32px] font-semibold leading-[1.1] sm:text-[42px]">
          You already have the time. Decide what it is for.
        </h2>
        <p className="measure mt-4 text-[16.5px] leading-relaxed text-ink-soft">
          Three minutes of questions, and you will have a plan that fits the life you actually have.
        </p>
        <ButtonLink href="/assessment" size="lg" className="mt-8">Build my plan</ButtonLink>
      </div>
    </section>
  );
}
