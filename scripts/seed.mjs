/**
 * Seeds the content tables from src/content/*.
 *
 * The running app reads its catalogue from the TypeScript modules in
 * src/content so the deterministic engine works with zero infrastructure.
 * The database is the durable, admin-editable mirror of that catalogue:
 * every row carries a `published` flag, and re-running this script is safe
 * (it upserts by primary key and never touches user data).
 *
 *   npm run db:seed
 */

import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Node's built-in type stripping runs the content modules directly; they hold
// plain data and only type-only imports, so no build step is needed here.

const root = process.cwd();
const file = process.env.DATABASE_FILE ?? path.join(root, "db", "unrot.sqlite");
mkdirSync(path.dirname(file), { recursive: true });

const db = new DatabaseSync(file);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
db.exec(readFileSync(path.join(root, "src", "lib", "db", "schema.sql"), "utf8"));

const { KNOWLEDGE } = await import(pathToFileURL(path.join(root, "src/content/knowledge.ts")).href);
const { ACTIVITIES, HOBBIES, COMMUNITIES, CHALLENGES } = await import(
  pathToFileURL(path.join(root, "src/content/activities.ts")).href
);

const J = (v) => JSON.stringify(v ?? []);
let counts = {};

function seed(label, rows, sql, toParams) {
  const stmt = db.prepare(sql);
  const run = db.prepare("BEGIN");
  run.run();
  try {
    for (const row of rows) stmt.run(...toParams(row));
    db.prepare("COMMIT").run();
  } catch (err) {
    db.prepare("ROLLBACK").run();
    throw err;
  }
  counts[label] = rows.length;
}

seed(
  "knowledge_items",
  KNOWLEDGE,
  `INSERT INTO knowledge_items (id, title, category, minutes, body, takeaway, reflection, action, tags, published)
   VALUES (?,?,?,?,?,?,?,?,?,1)
   ON CONFLICT(id) DO UPDATE SET
     title=excluded.title, category=excluded.category, minutes=excluded.minutes, body=excluded.body,
     takeaway=excluded.takeaway, reflection=excluded.reflection, action=excluded.action, tags=excluded.tags`,
  (k) => [k.id, k.title, k.category, k.minutes, J(k.body), k.takeaway, k.reflection, k.action, J(k.tags)],
);

seed(
  "activities",
  ACTIVITIES,
  `INSERT INTO activities (id, title, kind, detail, min_minutes, max_minutes, difficulty, interests, modes, published)
   VALUES (?,?,?,?,?,?,?,?,?,1)
   ON CONFLICT(id) DO UPDATE SET
     title=excluded.title, kind=excluded.kind, detail=excluded.detail, min_minutes=excluded.min_minutes,
     max_minutes=excluded.max_minutes, difficulty=excluded.difficulty, interests=excluded.interests, modes=excluded.modes`,
  (a) => [a.id, a.title, a.kind, a.detail, a.minMinutes, a.maxMinutes, a.difficulty, J(a.interests), J(a.modes)],
);

seed(
  "hobbies",
  HOBBIES,
  `INSERT INTO hobbies (id, name, blurb, start_cost, first_step, interests, published)
   VALUES (?,?,?,?,?,?,1)
   ON CONFLICT(id) DO UPDATE SET
     name=excluded.name, blurb=excluded.blurb, start_cost=excluded.start_cost,
     first_step=excluded.first_step, interests=excluded.interests`,
  (h) => [h.id, h.name, h.blurb, h.startCost, h.firstStep, J(h.interests)],
);

seed(
  "community_categories",
  COMMUNITIES,
  `INSERT INTO community_categories (id, name, description, where_hint, interests, minor_friendly, note, published)
   VALUES (?,?,?,?,?,?,?,1)
   ON CONFLICT(id) DO UPDATE SET
     name=excluded.name, description=excluded.description, where_hint=excluded.where_hint,
     interests=excluded.interests, minor_friendly=excluded.minor_friendly, note=excluded.note`,
  (c) => [c.id, c.name, c.description, c.where, J(c.interests), c.minorFriendly ? 1 : 0, c.note ?? null],
);

seed(
  "daily_challenges",
  CHALLENGES,
  `INSERT INTO daily_challenges (id, title, detail, minutes, kind, published)
   VALUES (?,?,?,?,?,1)
   ON CONFLICT(id) DO UPDATE SET
     title=excluded.title, detail=excluded.detail, minutes=excluded.minutes, kind=excluded.kind`,
  (c) => [c.id, c.title, c.detail, c.minutes, c.kind],
);

// Feature flags the app reads at runtime.
const flag = db.prepare(
  `INSERT INTO feature_flags (key, enabled, updated_at) VALUES (?,?,?)
   ON CONFLICT(key) DO NOTHING`,
);
const now = new Date().toISOString();
for (const [key, on] of [
  ["ai_plan_generation", 1],
  ["ai_reset_generation", 1],
  ["weekly_review", 1],
  ["community_explore", 1],
]) {
  flag.run(key, on, now);
}

// Minimum content guarantees stated in the product spec.
const requirements = {
  knowledge_items: 30,
  activities: 30,
  hobbies: 15,
  community_categories: 15,
  daily_challenges: 10,
};

console.log("\nSeeded UNROT content into", path.relative(root, file));
let failed = false;
for (const [table, min] of Object.entries(requirements)) {
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE published = 1`).get();
  const ok = n >= min;
  if (!ok) failed = true;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${table.padEnd(22)} ${String(n).padStart(3)}  (minimum ${min})`);
}

db.close();

if (failed) {
  console.error("\nSeed did not meet the required content minimums.");
  process.exit(1);
}
console.log("\nDone.\n");
