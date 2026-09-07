-- UNROT relational schema.
-- Written in portable SQL. Ships on SQLite for local/demo use; the same shape
-- maps directly onto PostgreSQL for production (see README).

CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  display_name   TEXT,
  role           TEXT NOT NULL DEFAULT 'user',      -- 'user' | 'admin'
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id           TEXT PRIMARY KEY,                    -- hashed session token
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TEXT NOT NULL,
  expires_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS profiles (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  summary      TEXT NOT NULL,
  strengths    TEXT NOT NULL,                       -- JSON array
  friction     TEXT NOT NULL,                       -- JSON array
  priorities   TEXT NOT NULL,                       -- JSON array
  strategy     TEXT NOT NULL,
  source       TEXT NOT NULL DEFAULT 'deterministic',
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_profiles_user ON profiles(user_id);

CREATE TABLE IF NOT EXISTS assessment_sessions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES users(id) ON DELETE CASCADE,
  started_at    TEXT NOT NULL,
  completed_at  TEXT,
  life_stage    TEXT,
  free_minutes  INTEGER,
  structure     TEXT
);

CREATE TABLE IF NOT EXISTS assessment_answers (
  id            TEXT PRIMARY KEY,
  session_id    TEXT NOT NULL REFERENCES assessment_sessions(id) ON DELETE CASCADE,
  question_key  TEXT NOT NULL,
  value         TEXT NOT NULL                       -- JSON scalar or array
);
CREATE INDEX IF NOT EXISTS idx_answers_session ON assessment_answers(session_id);

CREATE TABLE IF NOT EXISTS goals (
  id        TEXT PRIMARY KEY,
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label     TEXT NOT NULL,
  active    INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS interests (
  id       TEXT PRIMARY KEY,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routines (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  generated_at  TEXT NOT NULL,
  source        TEXT NOT NULL,                      -- 'ai' | 'deterministic'
  note          TEXT,
  active        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_routines_user ON routines(user_id);

CREATE TABLE IF NOT EXISTS routine_items (
  id           TEXT PRIMARY KEY,
  routine_id   TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  day_index    INTEGER NOT NULL,
  position     INTEGER NOT NULL,
  title        TEXT NOT NULL,
  kind         TEXT NOT NULL,
  minutes      INTEGER NOT NULL,
  detail       TEXT NOT NULL,
  rationale    TEXT NOT NULL,
  difficulty   TEXT NOT NULL,
  optional     INTEGER NOT NULL DEFAULT 0,
  knowledge_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_routine_items_routine ON routine_items(routine_id);

CREATE TABLE IF NOT EXISTS activities (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  kind        TEXT NOT NULL,
  detail      TEXT NOT NULL,
  min_minutes INTEGER NOT NULL,
  max_minutes INTEGER NOT NULL,
  difficulty  TEXT NOT NULL,
  interests   TEXT,
  modes       TEXT,
  published   INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS activity_completions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id       TEXT NOT NULL,
  kind          TEXT NOT NULL,
  title         TEXT NOT NULL,
  minutes       INTEGER NOT NULL,
  origin        TEXT NOT NULL,                      -- 'plan' | 'reset' | 'knowledge'
  completed_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_completions_user ON activity_completions(user_id, completed_at);

CREATE TABLE IF NOT EXISTS activity_skips (
  id       TEXT PRIMARY KEY,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id  TEXT NOT NULL,
  kind     TEXT NOT NULL,
  at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_items (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  category   TEXT NOT NULL,
  minutes    INTEGER NOT NULL,
  body       TEXT NOT NULL,                         -- JSON array of paragraphs
  takeaway   TEXT NOT NULL,
  reflection TEXT NOT NULL,
  action     TEXT NOT NULL,
  tags       TEXT NOT NULL,                         -- JSON array
  published  INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS saved_knowledge (
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  knowledge_id TEXT NOT NULL REFERENCES knowledge_items(id) ON DELETE CASCADE,
  saved_at     TEXT NOT NULL,
  completed_at TEXT,
  PRIMARY KEY (user_id, knowledge_id)
);

CREATE TABLE IF NOT EXISTS weekly_reviews (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_of      TEXT NOT NULL,
  completed    INTEGER NOT NULL,
  minutes      INTEGER NOT NULL,
  knowledge    INTEGER NOT NULL,
  narrative    TEXT NOT NULL,
  adjustment   TEXT,
  source       TEXT NOT NULL,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS community_categories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  where_hint  TEXT NOT NULL,
  interests   TEXT NOT NULL,
  minor_friendly INTEGER NOT NULL DEFAULT 1,
  note        TEXT,
  published   INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS recommendations (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,                        -- 'knowledge' | 'activity' | 'community'
  target_id   TEXT NOT NULL,
  reason      TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan        TEXT NOT NULL DEFAULT 'free',         -- 'free' | 'pro'
  status      TEXT NOT NULL DEFAULT 'active',
  provider    TEXT,                                 -- payment provider, unset in MVP
  provider_ref TEXT,
  renews_at   TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_state (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  payload    TEXT NOT NULL,                         -- JSON snapshot for fast restore
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id         TEXT PRIMARY KEY,
  user_id    TEXT,                                  -- null for anonymous
  name       TEXT NOT NULL,
  props      TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_name ON analytics_events(name, created_at);

CREATE TABLE IF NOT EXISTS feature_flags (
  key        TEXT PRIMARY KEY,
  enabled    INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hobbies (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  blurb      TEXT NOT NULL,
  start_cost TEXT NOT NULL,                         -- 'free' | 'low' | 'medium'
  first_step TEXT NOT NULL,
  interests  TEXT NOT NULL,                         -- JSON array
  published  INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS daily_challenges (
  id        TEXT PRIMARY KEY,
  title     TEXT NOT NULL,
  detail    TEXT NOT NULL,
  minutes   INTEGER NOT NULL,
  kind      TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 1
);
