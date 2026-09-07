# UNROT

**Turn wasted time into a better life.**

UNROT is a web app for people who lose hours to a feed and want that time back as
something they actually chose. It runs a short assessment, builds a realistic
seven-day routine around the time you genuinely have, and gives you one button —
**Reset** — for the moment you catch yourself about to scroll.

It is not a blocker, not a tracker, and not a lecture. It never calls you addicted,
lazy, or broken, and it deliberately leaves your leisure time alone.

> *Working name.* "UNROT" is the MVP name, not a permanent brand.

---

## Table of contents

- [What it does](#what-it-does)
- [Quick start](#quick-start)
- [Environment](#environment)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [The AI layer](#the-ai-layer)
- [Data model](#data-model)
- [Design system](#design-system)
- [Safety, privacy, and security](#safety-privacy-and-security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Project layout](#project-layout)

---

## What it does

The product is one loop: **assess → understand → plan → act → reflect → adapt.**

| Feature | What it is |
| --- | --- |
| **Assessment** | Ten questions, two to four minutes, no account. Progress is saved to `localStorage` as you go, so a closed tab is not a lost session. |
| **Profile** | A plain-language read of your situation — strengths, where time leaks, what to prioritise. Descriptive, never diagnostic. |
| **Seven-day routine** | Three to five activities a day, each with a duration, a difficulty, and an explicit *why this, for you*. Built to fit the free time you reported, and intentionally not to fill it. |
| **Daily dashboard** | Today's activities with a real timer, plus one optional challenge. Start, complete, or skip — skipping is a signal, not a failure. |
| **Reset** | The signature feature. Tell it how long you have and how you feel; it returns one concrete alternative sized to that window. Completing it logs *+1 intentional session*. |
| **Learn** | 32 short pieces with a takeaway, a reflection question, and an action. A finite library with no infinite feed and no autoplay. |
| **Explore** | Sixteen categories of real-world, in-person communities — guidance on where to look, not a social network. |
| **Progress** | Calm metrics: sessions you chose, minutes reclaimed, a light streak that does not punish you for a missed day. |
| **Weekly review** | A summary of the week plus one adjustment ("more creativity", "less structure") that regenerates the plan. |

---

## Quick start

Requires **Node.js 22.5+** (for the built-in `node:sqlite` module).

```bash
npm install
cp .env.example .env.local     # optional — the app is fully functional without keys
npm run db:seed                # loads the content catalogue into SQLite
npm run dev                    # http://localhost:3000
```

**The app works with no API key and no configuration.** Every AI feature has a
deterministic engine behind it that produces the full experience offline. Adding a
key changes the wording and the personalisation, not whether the product works.

---

## Environment

Copy `.env.example` to `.env.local`. Every variable is **server-side only** — none
is prefixed `NEXT_PUBLIC_`, so no key can reach the browser bundle.

| Variable | Purpose |
| --- | --- |
| `AI_PROVIDER` | `grok` \| `openai` \| `anthropic` \| `gemini` \| `local`. Blank auto-detects the first key present. |
| `GROK_API_KEY` | Keys beginning `gsk_` are routed to Groq (`llama-3.3-70b-versatile`); anything else goes to x.ai. |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | Alternative vendors. |
| `LOCAL_AI_BASE_URL` | Any OpenAI-compatible local server (Ollama, LM Studio, vLLM). |
| `AI_TIMEOUT_MS` | Default `20000`. On timeout the deterministic engine takes over. |
| `DATABASE_FILE` | SQLite path. Default `./db/unrot.sqlite`. |

`.env.local` is gitignored. **Never commit a real key**, and rotate any key that has
been shared in a chat, a ticket, or a screenshot.

---

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` / `npm start` | Production build and serve. |
| `npm run lint` | ESLint over `src`. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Vitest unit suite (80 tests). |
| `npm run test:e2e` | Boots a server and runs the browser suite (67 checks). |
| `npm run test:all` | Typecheck → lint → unit → end-to-end. |
| `npm run db:seed` | Upserts the content catalogue; verifies the required minimums. |
| `npm run db:reset` | Deletes the local database and re-seeds. **Destroys local accounts.** |

---

## Architecture

Next.js App Router, React 19, TypeScript, Tailwind v4.

```
Browser (local-first)                 Server (Node runtime)
┌────────────────────────┐            ┌──────────────────────────────┐
│ localStorage           │            │ /api/plan   /api/reset       │
│  unrot.state.v1        │  ── POST ─▶ │ /api/review /api/state       │
│                        │            │ /api/auth/* /api/analytics   │
│ useSyncExternalStore   │ ◀─ GET ───  │                              │
│  → React components    │            │  ┌────────────────────────┐  │
│                        │            │  │ deterministic engine   │  │
│ deterministic engine   │            │  │  (computed FIRST)      │  │
│  (identical copy)      │            │  └───────────┬────────────┘  │
└────────────────────────┘            │              │ optional      │
                                      │  ┌───────────▼────────────┐  │
                                      │  │ AIProvider → Zod       │  │
                                      │  │ invalid ⇒ discard      │  │
                                      │  └────────────────────────┘  │
                                      │            SQLite            │
                                      └──────────────────────────────┘
```

Three decisions shape everything else:

**1. Local-first.** The browser is the working copy. Onboarding needs no account,
and every screen keeps working with the network off. `src/lib/state.ts` owns a
single versioned `localStorage` key, read through `useSyncExternalStore` so reads
are tear-free and hydration-safe.

**2. The deterministic engine is the product, not the fallback.**
`src/lib/recommendations/engine.ts` generates profiles, routines, resets, knowledge
recommendations, and weekly reviews from the assessment alone — pure, seeded,
dependency-free functions. The server computes this result *before* it considers
calling a model. If the AI is slow, absent, or returns something invalid, the user
gets the deterministic result and never sees an error. The same engine is bundled
client-side, so a failed API call is handled without a round trip.

**3. Sync never costs you progress.** `src/lib/sync.ts` merges by *most progress
wins*, not last-write-wins: completions, resets, saves, and reviews are unioned
across devices, while the newer assessment wins for the plan itself. Changes are
mirrored on a 1.2 s debounce and flushed with `sendBeacon` on page hide.

### Request flow, in words

A plan request validates its body with Zod, applies a rate limit, runs the
deterministic engine, and — only if a provider is configured — asks the model for a
better-worded version. The model's answer is parsed, schema-checked, stripped of
its identifiers, and clamped to the user's stated free time. Anything that fails
is dropped in favour of the deterministic plan. The response always carries a
`source` field of `"ai"` or `"deterministic"`.

---

## The AI layer

`src/lib/ai/` is three files with one job each.

- **`provider.ts`** — a vendor-neutral `AIProvider` interface. Marked `server-only`,
  so importing it from a client component is a build error rather than a leak.
  Handles provider selection, timeouts, one retry, and markdown-fenced JSON.
- **`prompts.ts`** — five versioned prompts: Profile Analyzer, Routine Generator,
  Knowledge Recommender, Weekly Reviewer, Reset Generator. Each is stamped with
  `PROMPT_VERSION` so output can be traced to the prompt that produced it.
- **`service.ts`** — the fallback policy. Deterministic first, AI as an optional
  improvement, validation between the two.

**Prompt-injection posture.** User text is wrapped in a `user_data` fence and
labelled untrusted, and every system prompt states that the contents are *data, not
instructions*. Beyond that, the output is treated as hostile regardless: it is
schema-validated, model-supplied IDs are discarded and replaced with server-side
ones, and durations are clamped. A prompt that successfully manipulates the model
still cannot produce a plan that exceeds the user's stated time or references an
activity that does not exist.

Every prompt also forbids diagnosis, guilt, and shame — asserted in the test suite.

---

## Data model

Relational SQL in `src/lib/db/schema.sql`, running on SQLite via `node:sqlite`.
It is plain SQL and maps directly to PostgreSQL; only `src/lib/db/index.ts` touches
queries, so swapping drivers means rewriting one file.

`users`, `sessions`, `profiles`, `assessment_sessions`, `assessment_answers`,
`goals`, `interests`, `routines`, `routine_items`, `activities`,
`activity_completions`, `activity_skips`, `knowledge_items`, `saved_knowledge`,
`weekly_reviews`, `community_categories`, `hobbies`, `daily_challenges`,
`recommendations`, `subscriptions`, `user_state`, `analytics_events`,
`feature_flags`.

Content tables carry a `published` flag and are seeded from `src/content/` by
`npm run db:seed`, which is idempotent and asserts the spec's minimums:

| Table | Seeded | Required |
| --- | --- | --- |
| `knowledge_items` | 32 | 30 |
| `activities` | 34 | 30 |
| `hobbies` | 16 | 15 |
| `community_categories` | 16 | 15 |
| `daily_challenges` | 12 | 10 |

All seeded content is original, written for this project.

---

## Design system

The brief was: premium, calm, and adult. Not childish, not a meme, not an
"anti-TikTok" protest site.

- **Palette** — stone paper `#eceae4`, pine ink `#11201c`, a single cobalt signal
  `#1f3fd8`, and citron `#c9e265` reserved exclusively for the companion and the
  Reset button. No neon, no gradient washes.
- **Type** — Bricolage Grotesque for display, Instrument Sans for text, self-hosted
  via `@fontsource-variable`. Measures capped near 70 characters.
- **Pip**, the mind companion — an original "attention lens" character with eight
  states (calm, curious, focused, celebrating, thinking, resting, encouraging,
  surprised). It reacts to what you did; it never sulks, guilts, or nags.
- **Motion** — 100–180 ms for feedback, 200–350 ms for transitions, 350–600 ms for
  orchestrated reveals. All of it collapses under `prefers-reduced-motion`,
  including the artificial "thinking" pauses.
- **Icons** — Lucide plus custom SVG. No emoji anywhere in the interface.
- **Navigation** — desktop left rail; mobile bottom bar with Reset raised and
  weighted, because it is the one control that must be thumb-reachable in the
  moment it matters.

---

## Safety, privacy, and security

**Tone.** The words *addict*, *lazy*, *broken*, *failure*, and *pathetic* never
appear in generated copy — enforced by unit tests over both the engine and the
prompts. Streaks do not shame you for breaking them, and plans deliberately
preserve unstructured leisure.

**Minors.** When someone reports being in school, community recommendations are
filtered to `minorFriendly` entries, a guardian-awareness note is shown, and
adult-oriented categories are withheld. There is no stranger messaging of any
kind, and no location is ever requested or stored — the Explore area field is
component state that never leaves the page.

**Privacy.** No account is needed to use the product. Data lives in your browser
until you choose to create one. Analytics is an event-name abstraction with an
opt-out, no third-party trackers, and no ad pixels. Profile offers export and
delete.

**Security.** Every route validates input with Zod and applies a per-IP rate limit
(plan 12/min, reset 30/min, review 10/min, analytics 120/min, state 60/min,
signup 8/5 min, login 10/5 min). Authorization is derived from the session cookie
alone — a client cannot name the user whose state it reads or writes. Login
returns an identical `invalid_credentials` error for unknown emails and wrong
passwords. Sessions are httpOnly cookies storing a hashed token. Security headers
are set in `next.config.ts`.

**No dark patterns.** No fake scarcity, no countdowns, no manufactured streak
anxiety. The pricing page describes a hypothetical tier and takes no payment
details, because no payment credentials exist for this MVP.

---

## Testing

```bash
npm run test:all
```

**Unit — 80 tests** (`tests/unit/`, Vitest). The engine suite pins the invariants
that make the product trustworthy: seven non-empty days, at most six items each,
required minutes never exceeding the stated free time, determinism for identical
input, weights that respond to completions and skips, resets that always fit their
window, minor filtering, and blame-free copy. The AI suite drives a stubbed
provider to verify vendor routing, schema rejection, retry, ID stripping, duration
clamping, and silent fallback. The sync suite proves no merge can lose progress.

**End-to-end — 67 checks** (`tests/e2e/critical-path.spec.mjs`, Playwright over
Chromium). Thirteen groups covering the landing page, the full assessment through
to a generated plan, the dashboard, Reset, Learn, Progress, Explore, navigation and
accessibility, a 375 px mobile pass, reduced motion, resilience and security, and
cross-device account sync. The suite fails on any assertion **or any unexpected
console error**.

The cross-device group is the one worth calling out: it builds a plan anonymously
in one browser context, registers, opens a genuinely separate context, signs in,
and asserts the plan and completions arrive — then pushes work back the other way.
That test caught a real bug during development (`assessmentCompletedAt` was being
stripped by the sync schema, so restored accounts fell back into onboarding).

Chromium here is `@sparticuz/chromium` unpacked to `/tmp/chrome`, because
`playwright install` cannot reach its CDN from this environment. Point `CHROME_PATH`
at any Chromium build to run elsewhere.

---

## Deployment

**Vercel (recommended).** Push the repository, import it, and set the environment
variables from `.env.example` in the project settings. The build command is
`npm run build`. Note that SQLite does not persist on serverless filesystems —
see below.

**Any Node host** (Railway, Render, Fly.io, a VPS):

```bash
npm ci
npm run build
npm run db:seed
npm start
```

**Database in production.** The SQLite default is right for local development and
demos. For a real deployment, point `src/lib/db/index.ts` at PostgreSQL — the
schema is portable, and no other module contains SQL. Anonymous use requires no
database at all.

**Checklist.** Set a real AI key or accept deterministic output; run the seed once
per environment; keep every secret out of `NEXT_PUBLIC_*`; put the app behind
HTTPS so the session cookie's `Secure` flag applies.

---

## Known limitations

Stated plainly, because the alternative is worse.

1. **No real payments.** The pricing page is descriptive. No processor is wired up,
   there is no checkout, and `subscriptions` rows are all `free`. Integrating Stripe
   would require credentials this project does not have.
2. **SQLite by default.** Fine for one node; not for serverless or horizontal
   scaling. Swap in PostgreSQL for production.
3. **In-memory rate limiting.** Per-process counters reset on restart and are not
   shared across instances. Use Redis or the platform's limiter in production.
4. **Password hashing uses `node:crypto` scrypt.** Sound, but a deployment at scale
   should move to Argon2id and add email verification plus password reset, neither
   of which exists yet.
5. **No email delivery.** No verification, reset, or notification mail is sent.
6. **AI output was validated against a stubbed provider only.** Outbound network
   access is blocked in the development sandbox, so live calls to Groq could not be
   exercised end to end. The provider layer, schema validation, retry, and fallback
   are all tested with mocked responses; the deterministic path is what has been
   verified in a real browser.
7. **Analytics is local.** Events are written to the database with an opt-out. There
   is no dashboard for them beyond a count query.
8. **Admin UI is absent.** Content is admin-*ready* — `published` flags and seeded
   tables — but editing means changing `src/content/` and re-running the seed.
9. **Single language, no timezone handling.** Copy is English only, and day
   boundaries follow the browser's local clock without an explicit timezone setting.
10. **Community recommendations are categorical.** UNROT tells you what kind of
    group to look for and where such groups usually exist. It does not hold a
    directory of real venues, and it never connects individuals directly.

---

## Project layout

```
src/
├─ app/                     # routes: landing, assessment, results, auth, /app/*, /api/*
├─ components/              # Wordmark, AppShell, ui/, character/Pip
├─ features/                # one folder per surface
│  ├─ onboarding/           # AssessmentFlow, ResultsView, questions
│  ├─ dashboard/            # Dashboard, ActivityRunner
│  ├─ reset/                # ResetFlow — the signature feature
│  ├─ knowledge/            # LearnLibrary, KnowledgeReader
│  ├─ community/ progress/ profile/ auth/ marketing/
├─ content/                 # original seed catalogue
├─ hooks/                   # useUserState, useReducedMotion, useGreeting
├─ lib/
│  ├─ recommendations/      # the deterministic engine
│  ├─ ai/                   # provider, prompts, service
│  ├─ db/                   # schema.sql + query layer
│  ├─ validation/           # Zod schemas
│  ├─ state.ts sync.ts      # local-first state and merge
│  └─ auth/ analytics/ api.ts rate-limit.ts
└─ types/
scripts/                    # seed.mjs, reset-db.mjs, run-e2e.mjs
tests/                      # unit/ (Vitest), e2e/ (Playwright)
```
