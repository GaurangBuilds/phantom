-- P2P Mesh tables
CREATE TABLE IF NOT EXISTS p2p_peers (
    peer_id TEXT PRIMARY KEY,
    user_id TEXT,
    multiaddrs TEXT DEFAULT '[]',
    last_seen INTEGER DEFAULT (strftime('%s', 'now')),
    connected INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS p2p_sync_state (
    peer_id TEXT PRIMARY KEY,
    last_sync INTEGER,
    sync_status TEXT DEFAULT 'idle',
    last_error TEXT,
    synced_tables TEXT DEFAULT '[]',
    bytes_synced INTEGER DEFAULT 0,
    FOREIGN KEY (peer_id) REFERENCES p2p_peers(peer_id) ON DELETE CASCADE
);

-- CRDT sync metadata
CREATE TABLE IF NOT EXISTS sync_metadata (
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    version INTEGER DEFAULT 0,
    last_modified INTEGER DEFAULT (strftime('%s', 'now')),
    crdt_data BLOB,
    synced INTEGER DEFAULT 0,
    PRIMARY KEY (table_name, record_id)
);

-- Local-first pending operations
CREATE TABLE IF NOT EXISTS pending_operations (
    id TEXT PRIMARY KEY,
    table_name TEXT NOT NULL,
    operation TEXT NOT NULL, -- 'insert', 'update', 'delete'
    record_id TEXT NOT NULL,
    data TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    retries INTEGER DEFAULT 0,
    synced INTEGER DEFAULT 0
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_p2p_peers_user ON p2p_peers(user_id);
CREATE INDEX IF NOT EXISTS idx_sync_metadata_table ON sync_metadata(table_name);
CREATE INDEX IF NOT EXISTS idx_pending_ops_synced ON pending_operations(synced, created_at);