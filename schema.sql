CREATE TABLE IF NOT EXISTS tracker_state (
  user_key TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
