import "server-only";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * Storage layer.
 *
 * The MVP ships with SQLite via node:sqlite so the whole product runs with
 * `npm install && npm run dev` and no external service. The schema in
 * schema.sql is plain SQL and maps directly to PostgreSQL; swapping drivers
 * means reimplementing this module's exported functions only — nothing above
 * this layer touches SQL.
 */

let db: DatabaseSync | null = null;

function dbFile() {
  return process.env.DATABASE_FILE ?? path.join(process.cwd(), "db", "unrot.sqlite");
}

export function getDb(): DatabaseSync {
  if (db) return db;
  const file = dbFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const instance = new DatabaseSync(file);
  instance.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const schema = readFileSync(path.join(process.cwd(), "src", "lib", "db", "schema.sql"), "utf8");
  instance.exec(schema);
  db = instance;
  return db;
}

export const newId = () => randomUUID();
export const nowISO = () => new Date().toISOString();

/* ------------------------------- Users ------------------------------- */

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  role: string;
  created_at: string;
  updated_at: string;
}

export function findUserByEmail(email: string): UserRow | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email.toLowerCase()) as UserRow | undefined;
  return row ?? null;
}

export function findUserById(id: string): UserRow | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ?? null;
}

export function createUser(email: string, passwordHash: string, displayName?: string): UserRow {
  const id = newId();
  const ts = nowISO();
  getDb()
    .prepare(
      "INSERT INTO users (id, email, password_hash, display_name, role, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
    )
    .run(id, email.toLowerCase(), passwordHash, displayName ?? null, "user", ts, ts);
  getDb()
    .prepare("INSERT INTO subscriptions (id, user_id, plan, status, created_at) VALUES (?,?,?,?,?)")
    .run(newId(), id, "free", "active", ts);
  return findUserById(id)!;
}

/* ------------------------------ Sessions ------------------------------ */

export function createSession(userId: string, tokenHash: string, expiresAt: string) {
  getDb()
    .prepare("INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?,?,?,?)")
    .run(tokenHash, userId, nowISO(), expiresAt);
}

export function findSession(tokenHash: string): { user_id: string; expires_at: string } | null {
  const row = getDb()
    .prepare("SELECT user_id, expires_at FROM sessions WHERE id = ?")
    .get(tokenHash) as { user_id: string; expires_at: string } | undefined;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    deleteSession(tokenHash);
    return null;
  }
  return row;
}

export function deleteSession(tokenHash: string) {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(tokenHash);
}

/* ---------------------------- State snapshot ---------------------------- */

export function saveUserState(userId: string, payload: unknown) {
  const json = JSON.stringify(payload);
  getDb()
    .prepare(
      `INSERT INTO user_state (user_id, payload, updated_at) VALUES (?,?,?)
       ON CONFLICT(user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .run(userId, json, nowISO());
}

export function loadUserState<T = unknown>(userId: string): T | null {
  const row = getDb()
    .prepare("SELECT payload FROM user_state WHERE user_id = ?")
    .get(userId) as { payload: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.payload) as T;
  } catch {
    return null;
  }
}

/* ---------------------------- Completions ---------------------------- */

export function recordCompletion(userId: string, c: {
  itemId: string; kind: string; title: string; minutes: number; origin: string; completedAt: string;
}) {
  getDb()
    .prepare(
      "INSERT INTO activity_completions (id, user_id, item_id, kind, title, minutes, origin, completed_at) VALUES (?,?,?,?,?,?,?,?)",
    )
    .run(newId(), userId, c.itemId, c.kind, c.title, c.minutes, c.origin, c.completedAt);
}

/* ----------------------------- Analytics ----------------------------- */

export function recordEvent(name: string, userId: string | null, props?: unknown) {
  getDb()
    .prepare("INSERT INTO analytics_events (id, user_id, name, props, created_at) VALUES (?,?,?,?,?)")
    .run(newId(), userId, name, props ? JSON.stringify(props) : null, nowISO());
}

export function eventCounts(): { name: string; n: number }[] {
  return getDb()
    .prepare("SELECT name, COUNT(*) as n FROM analytics_events GROUP BY name ORDER BY n DESC")
    .all() as { name: string; n: number }[];
}

/* --------------------------- Subscriptions --------------------------- */

export function getSubscription(userId: string) {
  return getDb().prepare("SELECT * FROM subscriptions WHERE user_id = ?").get(userId) as
    | { plan: string; status: string }
    | undefined;
}

/* --------------------------- Feature flags --------------------------- */

export function getFlag(key: string, fallback = false): boolean {
  const row = getDb().prepare("SELECT enabled FROM feature_flags WHERE key = ?").get(key) as
    | { enabled: number }
    | undefined;
  return row ? row.enabled === 1 : fallback;
}

export function setFlag(key: string, enabled: boolean) {
  getDb()
    .prepare(
      `INSERT INTO feature_flags (key, enabled, updated_at) VALUES (?,?,?)
       ON CONFLICT(key) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at`,
    )
    .run(key, enabled ? 1 : 0, nowISO());
}
