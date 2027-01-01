-- Creates missing tables and is safe to re-run.

-- A counted campaign. Dates are YYYY-MM-DD and empty when that side is open.
CREATE TABLE IF NOT EXISTS initiatives (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL DEFAULT '',
    end_date TEXT NOT NULL DEFAULT '',
    goal INTEGER,                        -- NULL means no target
    max_per_day INTEGER,                 -- most one person may add for one date; NULL means no limit
    center_id INTEGER,                   -- Sai Commons center whose editors manage it; NULL for administrators only
    archived INTEGER NOT NULL DEFAULT 0, -- closed to new entries
    created_by TEXT,                     -- Sai Commons user ID; NULL once that account is deleted
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Holds every entry that names no initiative.
INSERT OR IGNORE INTO initiatives (id, name) VALUES ('general', 'General');

CREATE TABLE IF NOT EXISTS chants (
    id TEXT PRIMARY KEY,
    initiative_id TEXT NOT NULL DEFAULT 'general',
    device_id TEXT,                      -- random per browser or install; kept only for initiatives with a daily limit
    user_id TEXT,
    name TEXT,
    date TEXT NOT NULL,
    ip TEXT,
    country TEXT,
    city TEXT,
    latitude REAL,
    longitude REAL,
    count INTEGER NOT NULL CHECK (count >= 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS chants_user_id ON chants(user_id);
CREATE INDEX IF NOT EXISTS chants_date ON chants(date);
CREATE INDEX IF NOT EXISTS chants_initiative ON chants(initiative_id, date);