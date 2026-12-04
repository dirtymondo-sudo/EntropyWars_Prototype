-- 007_perf_beacons.sql — THE PERF BEACON (2026-12-04, mondo: "im fucking tired of sending you f3 readings").
-- One row a minute of play a page: the page's own frame numbers (three-renderer.js THE PERF BEACON), posted to /api/perf.
-- No account, no name, no address. `sid` is a random word made for one page load. `body` is the whole line (JSON): the
-- frame's named parts, the dips that closed in the window, what was built in it, where the player stood.
-- Trimmed by server.js (14 days, the newest 8,000 rows).
CREATE TABLE IF NOT EXISTS perf_beacons (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       TEXT NOT NULL DEFAULT (datetime('now')),
  sid      TEXT NOT NULL DEFAULT '',
  seq      INTEGER NOT NULL DEFAULT 0,
  mode     TEXT NOT NULL DEFAULT '',
  room     TEXT NOT NULL DEFAULT '',
  gpu      TEXT NOT NULL DEFAULT '',
  browser  TEXT NOT NULL DEFAULT '',
  os       TEXT NOT NULL DEFAULT '',
  canvas   TEXT NOT NULL DEFAULT '',
  secs     REAL NOT NULL DEFAULT 0,
  frames   INTEGER NOT NULL DEFAULT 0,
  fps      REAL NOT NULL DEFAULT 0,
  mid_ms   REAL NOT NULL DEFAULT 0,
  p99_ms   REAL NOT NULL DEFAULT 0,
  worst_ms REAL NOT NULL DEFAULT 0,
  cpu_ms   REAL NOT NULL DEFAULT 0,
  dips     INTEGER NOT NULL DEFAULT 0,
  body     TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS perf_beacons_at ON perf_beacons (at);
