CREATE TABLE restaurant_access (
 email TEXT PRIMARY KEY NOT NULL,
 password_hash TEXT,
 salt TEXT,
 invite_hash TEXT,
 invite_expires INTEGER,
 updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE restaurant_sessions (
 token_hash TEXT PRIMARY KEY NOT NULL,
 email TEXT NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX restaurant_sessions_expires ON restaurant_sessions(expires);
