CREATE TABLE IF NOT EXISTS chants (
    id TEXT PRIMARY KEY,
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