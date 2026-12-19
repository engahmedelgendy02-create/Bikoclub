CREATE TABLE IF NOT EXISTS club_layout (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 0,
 published_revision INTEGER NOT NULL DEFAULT 0,
 previous_revision INTEGER,
 draft TEXT,
 published TEXT,
 previous TEXT,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
INSERT OR IGNORE INTO club_layout(id) VALUES (1);
