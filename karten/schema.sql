CREATE TABLE IF NOT EXISTS progress (
  set_id  TEXT NOT NULL,
  card_id TEXT NOT NULL,
  level   INTEGER NOT NULL DEFAULT 0,
  last    TEXT,
  first   TEXT,
  updated INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (set_id, card_id)
);

-- Words added on the site ("Мои слова"). Fields mirror the card JSON of public/sets/*.json.
CREATE TABLE IF NOT EXISTS words (
  id TEXT PRIMARY KEY,
  set_id TEXT NOT NULL DEFAULT 'mine',
  w TEXT NOT NULL, art TEXT, pl TEXT, ipa TEXT, g TEXT, t TEXT, ex TEXT,
  vb TEXT,   -- JSON conjugation table
  cz TEXT,   -- JSON cloze {s, a, alt}
  created INTEGER NOT NULL, updated INTEGER NOT NULL
);

-- Article/plural dictionary (german-nouns, Wiktionary, CC BY-SA 4.0), loaded by tools/nouns_sql.py.
CREATE TABLE IF NOT EXISTS nouns (lemma TEXT PRIMARY KEY, art TEXT, pl TEXT) WITHOUT ROWID;

-- Sentences for the RU -> DE exercise. Generated once, repeated until translated with 10/10.
CREATE TABLE IF NOT EXISTS satz (
  id TEXT PRIMARY KEY, set_id TEXT NOT NULL, level TEXT, ru TEXT NOT NULL, de TEXT, words TEXT,
  created INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, best INTEGER, last_note INTEGER,
  last TEXT, due TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS satz_due ON satz(set_id, done, due);

-- Jobs for the PC worker (Codex / Claude on Illia's computer), see worker/README.md.
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, engine TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, prompt TEXT NOT NULL,
  status TEXT NOT NULL, result TEXT, error TEXT, created INTEGER NOT NULL, taken_at INTEGER, done_at INTEGER
);
CREATE INDEX IF NOT EXISTS jobs_pending ON jobs(status, created);
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
