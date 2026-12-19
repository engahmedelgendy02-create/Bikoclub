CREATE TABLE IF NOT EXISTS club_feedback (
  id TEXT PRIMARY KEY,
  actor_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('suggestion','complaint','story')),
  story_id TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS club_feedback_actor_time ON club_feedback (actor_hash, created_at);
