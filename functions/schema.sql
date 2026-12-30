-- One row per country. No IP addresses, identifiers, visit counts or times.
CREATE TABLE IF NOT EXISTS countries (
  code TEXT PRIMARY KEY,
  last_seen TEXT NOT NULL -- UTC date, YYYY-MM-DD
) WITHOUT ROWID;
