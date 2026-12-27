-- One row for each life. `secs` stays empty until the player beats Dhanraj and asks to be on the board.
CREATE TABLE runs (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  started INTEGER NOT NULL,
  name TEXT,
  secs INTEGER,
  cups INTEGER,
  at INTEGER,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX board ON runs (secs, at) WHERE secs IS NOT NULL AND hidden = 0;
