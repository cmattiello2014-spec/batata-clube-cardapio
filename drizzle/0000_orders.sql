CREATE TABLE orders (
 id TEXT PRIMARY KEY NOT NULL,
 request_key TEXT NOT NULL UNIQUE,
 request_hash TEXT NOT NULL,
 tracking_token TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 day TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new',
 snapshot TEXT NOT NULL,
 pix_checked INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX orders_day_created ON orders(day, created_at);
--> statement-breakpoint
CREATE TABLE request_limits (bucket TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL DEFAULT 0);
