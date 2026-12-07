-- Game profiles for overlay
CREATE TABLE IF NOT EXISTS game_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    game_executable TEXT NOT NULL,
    game_name TEXT NOT NULL,
    overlay_config TEXT NOT NULL DEFAULT '{}', -- JSON: position, size, opacity, widgets
    auto_detect INTEGER DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    UNIQUE (user_id, game_executable)
);

-- Rich presence / game activity
CREATE TABLE IF NOT EXISTS rich_presence (
    user_id TEXT PRIMARY KEY,
    game_name TEXT,
    game_executable TEXT,
    state TEXT,
    details TEXT,
    large_image_key TEXT,
    large_image_text TEXT,
    small_image_key TEXT,
    small_image_text TEXT,
    start_timestamp INTEGER,
    end_timestamp INTEGER,
    party_id TEXT,
    party_size INTEGER,
    party_max INTEGER,
    match_secret TEXT,
    join_secret TEXT,
    spectate_secret TEXT,
    instance INTEGER DEFAULT 0,
    updated_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Plugin manifests
CREATE TABLE IF NOT EXISTS plugin_manifests (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    wasm_hash TEXT NOT NULL,
    manifest_json TEXT NOT NULL,
    permissions TEXT DEFAULT '[]',
    enabled INTEGER DEFAULT 0,
    auto_update INTEGER DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- User plugins
CREATE TABLE IF NOT EXISTS user_plugins (
    id TEXT PRIMARY KEY,
    manifest_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    enabled INTEGER DEFAULT 0,
    config TEXT DEFAULT '{}',
    installed_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (manifest_id) REFERENCES plugin_manifests(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    UNIQUE (manifest_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_game_profiles_user ON game_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_rich_presence_user ON rich_presence(user_id);
CREATE INDEX IF NOT EXISTS idx_user_plugins_user ON user_plugins(user_id);