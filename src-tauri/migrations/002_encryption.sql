-- E2E Encryption tables (MLS)
CREATE TABLE IF NOT EXISTS mls_keys (
    user_id TEXT NOT NULL,
    epoch INTEGER NOT NULL,
    public_key TEXT NOT NULL,
    private_key_encrypted TEXT NOT NULL,
    epoch_start INTEGER DEFAULT (strftime('%s', 'now')),
    PRIMARY KEY (user_id, epoch),
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mls_groups (
    group_id TEXT PRIMARY KEY,
    name TEXT,
    creator_id TEXT NOT NULL,
    epoch INTEGER DEFAULT 0,
    cipher_suite INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (creator_id) REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS mls_group_members (
    group_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    index INTEGER NOT NULL,
    credential TEXT NOT NULL,
    public_key TEXT NOT NULL,
    joined_at INTEGER DEFAULT (strftime('%s', 'now')),
    PRIMARY KEY (group_id, user_id),
    FOREIGN KEY (group_id) REFERENCES mls_groups(group_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Encrypted messages
CREATE TABLE IF NOT EXISTS encrypted_messages (
    id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    ciphertext BLOB NOT NULL,
    nonce BLOB NOT NULL,
    epoch INTEGER NOT NULL,
    message_type INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Key backup for recovery
CREATE TABLE IF NOT EXISTS key_backups (
    user_id TEXT PRIMARY KEY,
    backup_encrypted TEXT NOT NULL,
    recovery_key_hash TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_encrypted_messages_channel ON encrypted_messages(channel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mls_keys_user ON mls_keys(user_id);