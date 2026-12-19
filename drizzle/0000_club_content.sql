CREATE TABLE IF NOT EXISTS club_content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  draft TEXT NOT NULL,
  published TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
INSERT OR IGNORE INTO club_content (id, draft, published, revision, updated_at)
VALUES (1, '{}', '{}', 0, CURRENT_TIMESTAMP);
