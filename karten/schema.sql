CREATE TABLE IF NOT EXISTS progress (
  set_id  TEXT NOT NULL,
  card_id TEXT NOT NULL,
  level   INTEGER NOT NULL DEFAULT 0,
  last    TEXT,
  first   TEXT,
  updated INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (set_id, card_id)
);
