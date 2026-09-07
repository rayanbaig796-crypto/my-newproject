/**
 * UNROT end-to-end critical path.
 *
 * Runs against a real Chromium via playwright-core. Covers the whole journey a
 * new user takes, plus the failure modes that must degrade gracefully.
 *
 *   node tests/e2e/critical-path.spec.mjs [baseUrl]
 */

import { chromium } from "playwright-core";

const BASE = process.argv[2] || "http://localhost:3000";
const EXEC = process.env.CHROME_PATH || "/tmp/chrome/chromium";

let passed = 0;
let failed = 0;
const failures = [];

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    failures.push(`${name}: ${err.message}`);
    console.log(`  FAIL  ${name}\n        ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const consoleErrors = [];

function watch(page) {
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(`${page.url()} :: ${m.text()}`);
  });
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()} :: PAGEERROR ${e.message}`));
}

/** Walks the full 10-question assessment. */
async function completeAssessment(page) {
  await page.goto(`${BASE}/assessment`, { waitUntil: "networkidle" });
  await page.waitForSelector("h1");

  for (let step = 0; step < 12; step++) {
    const heading = await page.locator("main h1").first().textContent();
    const options = page.locator('main button[aria-pressed], main button[role="radio"]');
    const count = await options.count();
    if (count === 0) break;

    // Interests needs 2+; everything else takes the first option.
    const picks = /interested in/i.test(heading ?? "") ? 3 : 1;
    for (let i = 0; i < Math.min(picks, count); i++) {
      await options.nth(i).click();
      await page.waitForTimeout(60);
    }

    const cta = page.locator("footer button", { hasText: /Continue|Build my plan|Skip/ }).last();
    await cta.click();
    await page.waitForTimeout(320);

    if (page.url().includes("/results")) break;
  }

  await page.waitForURL("**/results", { timeout: 25000 });
  await page.waitForLoadState("networkidle");
}

const browser = await chromium.launch({
  executablePath: EXEC,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
});

console.log(`\nUNROT end-to-end suite → ${BASE}\n`);

/* ------------------------- 1. Landing page ------------------------- */
console.log("Landing page");
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page);
  await page.goto(BASE, { waitUntil: "networkidle" });

  await check("loads with the hero headline", async () => {
    const h1 = await page.locator("h1").first().textContent();
    assert(/free time actually moved your life forward/i.test(h1), `got: ${h1}`);
  });

  await check("shows both calls to action", async () => {
    assert(await page.getByRole("link", { name: "Build my plan" }).first().isVisible(), "primary CTA missing");
    assert(await page.getByRole("link", { name: /See how it works/i }).first().isVisible(), "secondary CTA missing");
  });

  await check("renders every marketing section", async () => {
    for (const id of ["how", "plan", "knowledge", "pricing"]) {
      assert(await page.locator(`#${id}`).count() > 0, `section #${id} missing`);
    }
  });

  await check("has no horizontal overflow at 1440px", async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(overflow <= 1, `overflow of ${overflow}px`);
  });

  await check("FAQ disclosure opens on click", async () => {
    const btn = page.locator('[id^="faq-button-"]').nth(1);
    await btn.click();
    await page.waitForTimeout(200);
    assert((await btn.getAttribute("aria-expanded")) === "true", "aria-expanded did not update");
  });

  await check("hero animation does not break layout", async () => {
    await page.waitForTimeout(2600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(overflow <= 1, `overflow after animation: ${overflow}px`);
  });

  await ctx.close();
}

/* ---------------------- 2. Assessment → plan ---------------------- */
console.log("\nAssessment and plan generation");
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page);

  await check("completes all questions and reaches results", async () => {
    await completeAssessment(page);
    assert(page.url().includes("/results"), `ended at ${page.url()}`);
  });

  await check("generates a named profile", async () => {
    const h1 = await page.locator("main h1").first().textContent();
    assert(h1 && h1.trim().length > 3, `no profile title: ${h1}`);
  });

  await check("shows strengths, friction and priorities", async () => {
    for (const t of ["Your strengths", "Where time leaks", "Your priorities"]) {
      assert(await page.getByText(t).count() > 0, `missing panel: ${t}`);
    }
  });

  await check("shows a first day with durations and reasons", async () => {
    const items = page.locator("main ul li");
    assert(await items.count() >= 2, "too few plan items");
    assert(await page.getByText(/min/).count() > 0, "no durations shown");
  });

  await check("offers account creation without forcing it", async () => {
    assert(await page.getByRole("link", { name: /Create an account/i }).count() > 0, "no signup offer");
    assert(await page.getByRole("button", { name: /Continue without one/i }).count() > 0, "no skip option");
  });

  /* ------------------------- 3. Dashboard ------------------------- */
  console.log("\nDashboard");

  await check("navigates to the dashboard", async () => {
    await page.getByRole("link", { name: /Go to today/i }).click();
    await page.waitForURL("**/app", { timeout: 15000 });
    await page.waitForLoadState("networkidle");
  });

  await check("asks the one question that matters", async () => {
    const h1 = await page.locator("main h1").first().textContent();
    assert(/What will you do today|That's your day/i.test(h1), `got: ${h1}`);
  });

  await check("presents a primary activity with duration and rationale", async () => {
    assert(await page.locator("main article").first().isVisible(), "no primary card");
    assert(await page.getByText(/minutes/).count() > 0, "no duration");
  });

  await check("shows the Reset entry point prominently", async () => {
    assert(await page.getByText("I was about to scroll").first().isVisible(), "reset portal missing");
  });

  let before = 0;
  await check("completes an activity and updates state", async () => {
    before = await page.getByText("Completed today").count();
    await page.getByRole("button", { name: "Mark complete" }).first().click();
    await page.waitForTimeout(600);
    assert(await page.getByText("Completed today").count() > before, "completion not recorded");
  });

  await check("persists completion across a page reload", async () => {
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    assert(await page.getByText("Completed today").count() > 0, "completion lost on reload");
  });

  await check("starts a timed session and can complete it", async () => {
    await page.getByRole("button", { name: /Start .*-minute session|^Start$/ }).first().click();
    await page.waitForTimeout(500);
    const dialog = page.locator('[role="dialog"]');
    assert(await dialog.isVisible(), "session dialog did not open");
    await page.getByRole("button", { name: /I'm done|I’m done/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: "Complete activity" }).click();
    await page.waitForTimeout(500);
    assert(!(await dialog.isVisible().catch(() => false)), "dialog did not close");
  });

  /* --------------------------- 4. Reset --------------------------- */
  console.log("\nReset flow");

  await check("opens the reset flow", async () => {
    await page.goto(`${BASE}/app/reset`, { waitUntil: "networkidle" });
    const h1 = await page.locator("main h1").first().textContent();
    assert(/about to scroll/i.test(h1), `got: ${h1}`);
  });

  await check("chooses a duration then a mood", async () => {
    await page.getByRole("button", { name: /^20/ }).click();
    await page.waitForTimeout(350);
    assert(await page.getByText("You have 20 minutes.").isVisible(), "mood step did not appear");
    await page.getByRole("button", { name: /Learn something/ }).click();
  });

  await check("generates an alternative that fits the time", async () => {
    await page.waitForSelector("text=Your 20-minute alternative", { timeout: 20000 });
    const steps = page.locator("main ol li");
    assert(await steps.count() >= 1, "no steps generated");
    assert(await page.getByText("Why this").isVisible(), "no rationale shown");
  });

  await check("completes the reset and confirms the outcome", async () => {
    await page.getByRole("button", { name: /Start 20-minute reset/ }).click();
    await page.waitForTimeout(500);
    assert(await page.getByText(/\+1 intentional session/).isVisible(), "no confirmation");
  });

  /* ------------------------- 5. Knowledge ------------------------- */
  console.log("\nKnowledge library");

  await check("lists knowledge with a daily piece", async () => {
    await page.goto(`${BASE}/app/learn`, { waitUntil: "networkidle" });
    assert(await page.getByText(/Today.s piece/).isVisible(), "no daily item");
  });

  await check("search filters the library", async () => {
    await page.getByRole("tab", { name: "Browse" }).click();
    await page.waitForTimeout(250);
    const all = await page.locator("main ul li").count();
    await page.locator("#k-search").fill("boredom");
    await page.waitForTimeout(400);
    const filtered = await page.locator("main ul li").count();
    assert(filtered < all && filtered > 0, `search did not filter (${all} → ${filtered})`);
  });

  await check("the reflection answer survives leaving the page", async () => {
    // The UI promises this text stays on the device; that promise is testable.
    await page.goto(`${BASE}/app/learn/k-boredom-useful`, { waitUntil: "networkidle" });
    await page.waitForSelector("#reflection", { timeout: 15000 });
    await page.locator("#reflection").fill("I usually reach straight for my phone.");
    await page.waitForTimeout(400);
    assert(await page.getByText("Saved on this device.").isVisible(), "no saved confirmation");

    await page.goto(`${BASE}/app/learn`, { waitUntil: "networkidle" });
    await page.goto(`${BASE}/app/learn/k-boredom-useful`, { waitUntil: "networkidle" });
    await page.waitForSelector("#reflection", { timeout: 15000 });
    await page.waitForTimeout(400);
    const restored = await page.locator("#reflection").inputValue();
    assert(restored === "I usually reach straight for my phone.", `lost the answer: ${restored}`);

    // Clearing the field must clear the stored copy too.
    await page.locator("#reflection").fill("");
    await page.waitForTimeout(300);
    const stored = await page.evaluate(() =>
      window.localStorage.getItem("unrot.reflection.k-boredom-useful"),
    );
    assert(stored === null, "cleared answer was still stored");
  });

  await check("opens an article and records the action", async () => {
    await page.goto(`${BASE}/app/learn`, { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: "Browse" }).click();
    await page.waitForTimeout(250);
    await page.locator("main ul li a").first().click();
    await page.waitForURL(/\/app\/learn\/.+/, { timeout: 15000 });
    await page.waitForLoadState("networkidle");
    await page.waitForSelector("text=The takeaway", { timeout: 15000 });
    assert(await page.getByText("The takeaway").first().isVisible(), "no takeaway section");
    assert(await page.getByText("Think about it").first().isVisible(), "no reflection");
    await page.getByRole("button", { name: "I did this" }).click();
    await page.waitForTimeout(400);
    assert(await page.getByRole("button", { name: "Logged as done" }).isVisible(), "action not logged");
  });

  await check("saving an item populates the saved tab", async () => {
    await page.getByRole("button", { name: /Save for later/ }).click();
    await page.waitForTimeout(300);
    await page.goto(`${BASE}/app/learn`, { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: /Saved/ }).click();
    await page.waitForTimeout(300);
    assert(await page.locator("main ul li").count() > 0, "saved item missing");
  });

  /* -------------------------- 6. Progress -------------------------- */
  console.log("\nProgress and weekly review");

  await check("shows metrics after activity", async () => {
    await page.goto(`${BASE}/app/progress`, { waitUntil: "networkidle" });
    assert(await page.getByText("Intentional sessions", { exact: true }).isVisible(), "no metrics");
  });

  await check("generates a weekly review", async () => {
    await page.getByRole("button", { name: /Review my week/ }).click();
    await page.waitForSelector("text=What should change next week?", { timeout: 20000 });
  });

  await check("applying an adjustment regenerates the plan", async () => {
    await page.getByRole("button", { name: "More creativity" }).click();
    await page.waitForTimeout(700);
    assert(await page.getByText(/rebuilt around/).isVisible(), "plan not regenerated");
  });

  /* --------------------------- 7. Explore --------------------------- */
  console.log("\nExplore");

  await check("shows hobbies, activities and communities", async () => {
    await page.goto(`${BASE}/app/explore`, { waitUntil: "networkidle" });
    assert(await page.locator("main ul li").count() > 0, "no hobbies");
    await page.getByRole("tab", { name: "Find your people" }).click();
    await page.waitForTimeout(300);
    assert(await page.getByText("How this works").isVisible(), "no safety framing");
  });

  await check("does not request geolocation", async () => {
    const html = await page.content();
    assert(!/navigator\.geolocation/.test(html), "geolocation referenced in page");
  });

  /* ------------------------- 8. Navigation ------------------------- */
  console.log("\nNavigation and accessibility");

  await check("every primary nav destination resolves", async () => {
    for (const [href, expect] of [
      ["/app", /What will you do today|That's your day/i],
      ["/app/reset", /about to scroll/i],
      ["/app/learn", /Learn/],
      ["/app/explore", /Explore/],
      ["/app/progress", /Progress/],
      ["/app/profile", /Profile/],
    ]) {
      await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
      const h1 = await page.locator("main h1").first().textContent();
      assert(expect.test(h1 ?? ""), `${href} → ${h1}`);
    }
  });

  await check("no link anywhere is dead", async () => {
    // Fake buttons and dead navigation are explicitly out of scope for this
    // product, so every internal href and in-page anchor is resolved for real.
    const broken = [];
    for (const route of ["/", "/privacy", "/safety", "/assessment", "/login", "/signup"]) {
      await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      const hrefs = await page.$$eval("a[href]", (as) =>
        [...new Set(as.map((a) => a.getAttribute("href")))],
      );

      for (const href of hrefs) {
        if (!href || href.startsWith("http") || href.startsWith("mailto")) continue;

        if (href.startsWith("#")) {
          const found = await page.evaluate((id) => !!document.getElementById(id), href.slice(1));
          if (!found) broken.push(`${route} → ${href} (no such anchor)`);
          continue;
        }

        const res = await page.request.get(`${BASE}${href.startsWith("/#") ? "/" : href.split("#")[0]}`);
        if (res.status() >= 400) broken.push(`${route} → ${href} (${res.status()})`);
      }
    }
    assert(broken.length === 0, `dead links:\n  ${broken.join("\n  ")}`);
  });

  await check("skip link is the first focusable element", async () => {
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const text = await page.evaluate(() => document.activeElement?.textContent?.trim());
    assert(/skip to content/i.test(text ?? ""), `first focus was: ${text}`);
  });

  await check("focus is visibly styled", async () => {
    const outline = await page.evaluate(() => {
      const el = document.querySelector("a[href='/assessment']");
      el?.focus();
      return getComputedStyle(el).outlineWidth;
    });
    assert(parseFloat(outline) > 0, `outline width ${outline}`);
  });

  await check("page has exactly one h1", async () => {
    for (const href of ["/", "/app", "/app/learn", "/privacy"]) {
      await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
      const n = await page.locator("h1").count();
      assert(n === 1, `${href} has ${n} h1 elements`);
    }
  });

  await check("all images and icons are labelled or hidden", async () => {
    await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    const bad = await page.evaluate(() =>
      Array.from(document.querySelectorAll("svg")).filter(
        (s) => !s.hasAttribute("aria-hidden") && !s.getAttribute("aria-label") && s.getAttribute("role") !== "img",
      ).length,
    );
    assert(bad === 0, `${bad} unlabelled svg elements`);
  });

  await check("buttons all have accessible names", async () => {
    const unnamed = await page.evaluate(() =>
      Array.from(document.querySelectorAll("button")).filter(
        (b) => !(b.textContent?.trim() || b.getAttribute("aria-label") || b.getAttribute("title")),
      ).length,
    );
    assert(unnamed === 0, `${unnamed} buttons without a name`);
  });

  await ctx.close();
}

/* -------------------------- 9. Mobile -------------------------- */
console.log("\nMobile (375px)");
{
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  watch(page);

  await check("landing page has no horizontal scroll", async () => {
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(2600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(overflow <= 1, `overflow of ${overflow}px`);
  });

  await check("completes the assessment on a phone viewport", async () => {
    await completeAssessment(page);
    assert(page.url().includes("/results"), `ended at ${page.url()}`);
  });

  await check("dashboard shows the bottom navigation", async () => {
    await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    const nav = page.locator("nav").last();
    assert(await nav.isVisible(), "bottom nav not visible");
    const box = await nav.boundingBox();
    assert(box.y > 600, `nav not at the bottom (y=${box.y})`);
  });

  await check("Reset is reachable and visually prioritised", async () => {
    const reset = page.locator('nav a[href="/app/reset"]').last();
    const box = await reset.boundingBox();
    assert(box.height >= 44 && box.width >= 44, `touch target too small: ${box.width}x${box.height}`);
  });

  await check("no horizontal scroll on any app page", async () => {
    for (const href of ["/app", "/app/reset", "/app/learn", "/app/explore", "/app/progress", "/app/profile"]) {
      await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(overflow <= 1, `${href} overflows by ${overflow}px`);
    }
  });

  await check("the companion never covers content", async () => {
    await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    const overlaps = await page.evaluate(() => {
      const pips = Array.from(document.querySelectorAll("[data-pip]"));
      const h1 = document.querySelector("main h1")?.getBoundingClientRect();
      if (!h1) return 0;
      return pips.filter((p) => {
        const r = p.getBoundingClientRect();
        return r.width > 0 && !(r.right < h1.left || r.left > h1.right || r.bottom < h1.top || r.top > h1.bottom);
      }).length;
    });
    assert(overlaps === 0, `${overlaps} overlapping companion elements`);
  });

  await ctx.close();
}

/* ---------------------- 10. Reduced motion ---------------------- */
console.log("\nReduced motion");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  watch(page);

  await check("landing page renders its end state immediately", async () => {
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    assert(await page.getByText("Learn one idea").first().isVisible(), "final state not shown");
  });

  await check("decorative animation is suppressed", async () => {
    const durations = await page.evaluate(() =>
      Array.from(document.querySelectorAll("svg, [style*='animation']"))
        .map((el) => getComputedStyle(el).animationDuration)
        .filter((d) => d && d !== "0s"),
    );
    const long = durations.filter((d) => parseFloat(d) > 0.01);
    assert(long.length === 0, `${long.length} animations still running: ${long.slice(0, 3)}`);
  });

  await check("assessment still completes with reduced motion", async () => {
    await completeAssessment(page);
    assert(page.url().includes("/results"), "did not reach results");
  });

  await ctx.close();
}

/* -------------------- 11. Resilience / security -------------------- */
console.log("\nResilience and security");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  watch(page);

  await check("falls back to the local engine when the API fails", async () => {
    await page.route("**/api/plan", (route) => route.fulfill({ status: 500, body: "{}" }));
    await completeAssessment(page);
    assert(page.url().includes("/results"), "no fallback plan generated");
    const h1 = await page.locator("main h1").first().textContent();
    assert(h1 && h1.trim().length > 3, "fallback produced no profile");
    await page.unroute("**/api/plan");
  });

  await check("reset falls back when its endpoint fails", async () => {
    await page.route("**/api/reset", (route) => route.abort());
    await page.goto(`${BASE}/app/reset`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^10/ }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Read/ }).first().click();
    await page.waitForSelector("text=Your 10-minute alternative", { timeout: 15000 });
    assert(await page.getByText(/Generated offline/).isVisible(), "no offline notice");
    await page.unroute("**/api/reset");
  });

  await check("unauthenticated state access is rejected", async () => {
    const res = await page.request.get(`${BASE}/api/state`);
    assert(res.status() === 401, `expected 401, got ${res.status()}`);
    const post = await page.request.post(`${BASE}/api/state`, { data: { answers: {} } });
    assert(post.status() === 401, `expected 401 on write, got ${post.status()}`);
  });

  await check("malformed API input is rejected with 4xx", async () => {
    const res = await page.request.post(`${BASE}/api/reset`, {
      data: { minutes: 9999, mood: "Doomscroll", answers: {} },
    });
    assert(res.status() >= 400 && res.status() < 500, `got ${res.status()}`);
  });

  await check("no API key is exposed to the browser", async () => {
    await page.goto(BASE, { waitUntil: "networkidle" });
    const leaked = await page.evaluate(async () => {
      const scripts = Array.from(document.querySelectorAll("script[src]")).map((s) => s.src);
      const bodies = await Promise.all(scripts.map((s) => fetch(s).then((r) => r.text()).catch(() => "")));
      const all = bodies.join("") + document.documentElement.innerHTML;
      return /gsk_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|GROK_API_KEY|ANTHROPIC_API_KEY/.test(all);
    });
    assert(!leaked, "an API key or key name appears in client-side code");
  });

  await check("health endpoint reports status without leaking secrets", async () => {
    const res = await page.request.get(`${BASE}/api/health`);
    const json = await res.json();
    assert(json.ok === true, "health not ok");
    assert(typeof json.ai.configured === "boolean", "no ai status");
    assert(!JSON.stringify(json).match(/gsk_|sk-/), "health leaked a key");
  });

  await check("rate limiting protects the AI endpoints", async () => {
    let limited = false;
    for (let i = 0; i < 40; i++) {
      const res = await page.request.post(`${BASE}/api/reset`, {
        data: { minutes: 5, mood: "Learn", answers: { wants: ["Learning"] } },
      });
      if (res.status() === 429) {
        limited = true;
        break;
      }
    }
    assert(limited, "no rate limiting observed after 40 requests");
  });

  await check("404 page renders for unknown routes", async () => {
    await page.goto(`${BASE}/this-does-not-exist`, { waitUntil: "networkidle" });
    assert(await page.getByText(/nothing here/i).isVisible(), "no 404 content");
  });

  await ctx.close();
}

/* ------------------------- 12. Account ------------------------- */
console.log("\nAccounts");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  watch(page);
  const email = `test-${Date.now()}@example.com`;

  await check("creates an account and lands in the app", async () => {
    await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
    await page.locator("#email").fill(email);
    await page.locator("#password").fill("a-long-enough-password");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/app", { timeout: 15000 });
  });

  await check("session is recognised by the API", async () => {
    const res = await page.request.get(`${BASE}/api/auth/me`);
    const json = await res.json();
    assert(json.user?.email === email, `unexpected user: ${JSON.stringify(json.user)}`);
  });

  await check("authenticated state read now succeeds", async () => {
    const res = await page.request.get(`${BASE}/api/state`);
    assert(res.status() === 200, `got ${res.status()}`);
  });

  await check("rejects a duplicate email", async () => {
    const res = await page.request.post(`${BASE}/api/auth/signup`, {
      data: { email, password: "another-long-password" },
    });
    assert(res.status() === 409, `expected 409, got ${res.status()}`);
  });

  await check("rejects a wrong password without revealing which field failed", async () => {
    const res = await page.request.post(`${BASE}/api/auth/login`, {
      data: { email, password: "wrong-password-here" },
    });
    assert(res.status() === 401, `expected 401, got ${res.status()}`);
    const body = await res.json();
    assert(body.error === "invalid_credentials", `leaky error: ${body.error}`);
  });

  await check("signing out clears the session", async () => {
    await page.request.post(`${BASE}/api/auth/logout`);
    const res = await page.request.get(`${BASE}/api/auth/me`);
    assert((await res.json()).user === null, "session survived logout");
  });

  await ctx.close();
}

/* ------------------- 13. Cross-device continuity ------------------- */
console.log("\nCross-device sync");
{
  const email = `sync-${Date.now()}@example.com`;
  const password = "a-long-enough-password";
  let planTitle = "";

  // Device A: build a plan anonymously, complete something, then register.
  const deviceA = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const a = await deviceA.newPage();
  watch(a);

  await check("device A builds a plan and completes an activity", async () => {
    await completeAssessment(a);
    await a.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    planTitle = (await a.locator("main h2, main h3").first().textContent())?.trim() ?? "";
    assert(planTitle.length > 0, "no plan rendered on device A");

    await a.getByRole("button", { name: "Mark complete" }).first().click();
    await a.waitForTimeout(500);
    assert(await a.getByText(/Completed today|1 intentional/i).first().isVisible(), "completion not recorded");
  });

  await check("device A keeps its plan after creating an account", async () => {
    await a.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
    await a.locator("#email").fill(email);
    await a.locator("#password").fill(password);
    await a.getByRole("button", { name: "Create account" }).click();
    await a.waitForURL("**/app", { timeout: 15000 });
    await a.waitForTimeout(1200);

    const state = await (await a.request.get(`${BASE}/api/state`)).json();
    assert(state.state, "nothing was mirrored to the server");
    assert(state.state.completions?.length >= 1, "completions were not uploaded");
  });

  // Device B: a genuinely separate browser context with empty storage.
  const deviceB = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const b = await deviceB.newPage();
  watch(b);

  await check("device B starts with no local plan", async () => {
    await b.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    const stored = await b.evaluate(() => window.localStorage.getItem("unrot.state.v1"));
    assert(!stored || !JSON.parse(stored).assessmentCompletedAt, "device B was not clean");
  });

  await check("signing in on device B restores the plan and the progress", async () => {
    await b.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await b.locator("#email").fill(email);
    await b.locator("#password").fill(password);
    await b.getByRole("button", { name: /Sign in|Log in/ }).click();
    await b.waitForURL("**/app", { timeout: 15000 });
    await b.waitForTimeout(1500);

    const restored = await b.evaluate(() => {
      const raw = window.localStorage.getItem("unrot.state.v1");
      return raw ? JSON.parse(raw) : null;
    });
    assert(restored?.assessmentCompletedAt, "assessment did not travel to device B");
    assert(restored?.plan?.days?.length === 7, "plan did not travel to device B");
    assert(restored?.completions?.length >= 1, "progress did not travel to device B");
  });

  await check("device B renders the restored plan rather than onboarding", async () => {
    await b.goto(`${BASE}/app`, { waitUntil: "networkidle" });
    await b.waitForTimeout(600);
    assert(!b.url().includes("/assessment"), "device B was pushed back into onboarding");
    assert(await b.getByText(/What will you do today|Start here/i).first().isVisible(), "no dashboard");
  });

  await check("work done on device B flows back to device A", async () => {
    const before = (await (await b.request.get(`${BASE}/api/state`)).json()).state.completions.length;

    const marks = b.getByRole("button", { name: "Mark complete" });
    if (await marks.count()) {
      await marks.first().click();
    } else {
      await b.getByRole("button", { name: "Done" }).first().click();
    }
    await b.waitForTimeout(2000);

    const after = (await (await b.request.get(`${BASE}/api/state`)).json()).state.completions.length;
    assert(after > before, `completion did not sync up (${before} → ${after})`);

    await a.reload({ waitUntil: "networkidle" });
    await a.waitForTimeout(1800);
    const onA = await a.evaluate(() => JSON.parse(window.localStorage.getItem("unrot.state.v1")).completions.length);
    assert(onA >= after, `device A did not receive device B's work (${onA} vs ${after})`);
  });

  await check("signing out clears the plan from a shared browser", async () => {
    await b.goto(`${BASE}/app/profile`, { waitUntil: "networkidle" });
    await b.getByRole("button", { name: "Sign out" }).click();
    await b.waitForTimeout(1500);
    const stored = await b.evaluate(() => window.localStorage.getItem("unrot.state.v1"));
    assert(!stored || !JSON.parse(stored).assessmentCompletedAt, "plan survived sign-out on a shared device");
  });

  await deviceA.close();
  await deviceB.close();
}

/* -------------------------- Results -------------------------- */
await browser.close();

// Errors produced by the deliberately-injected API failures are expected.
const realErrors = consoleErrors.filter(
  (e) =>
    !/favicon/.test(e) &&
    !/Failed to load resource: the server responded with a status of 4/.test(e) &&
    !/Failed to load resource: the server responded with a status of 500/.test(e) &&
    !/net::ERR_FAILED/.test(e),
);

console.log("\n" + "─".repeat(60));
console.log(`Passed: ${passed}   Failed: ${failed}`);
if (realErrors.length) {
  console.log(`\nConsole errors (${realErrors.length}):`);
  for (const e of realErrors.slice(0, 10)) console.log(`  ${e}`);
} else {
  console.log("Console errors: none");
}
if (failures.length) {
  console.log("\nFailures:");
  for (const f of failures) console.log(`  - ${f}`);
}
console.log("─".repeat(60) + "\n");

process.exit(failed > 0 || realErrors.length > 0 ? 1 : 0);
