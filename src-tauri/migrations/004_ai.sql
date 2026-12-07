-- AI tables
CREATE TABLE IF NOT EXISTS ai_models (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    model_url TEXT NOT NULL,
    tokenizer_url TEXT,
    type TEXT NOT NULL, -- 'llm', 'embedding', 'whisper', 'classification'
    max_tokens INTEGER,
    temperature REAL,
    top_p REAL,
    device_preference TEXT DEFAULT 'auto',
    size_bytes INTEGER,
    quantized INTEGER DEFAULT 0,
    downloaded INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE TABLE IF NOT EXISTS ai_summaries (
    id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    message_range_start TEXT,
    message_range_end TEXT,
    summary TEXT NOT NULL,
    model_used TEXT NOT NULL,
    token_count INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
    UNIQUE (channel_id, message_range_start, message_range_end)
);

CREATE TABLE IF NOT EXISTS voice_transcriptions (
    id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    audio_segment_id TEXT,
    transcript TEXT NOT NULL,
    confidence REAL,
    language TEXT DEFAULT 'en',
    start_time_ms INTEGER,
    end_time_ms INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_moderation_flags (
    id TEXT PRIMARY KEY,
    message_id TEXT NOT NULL,
    flag_type TEXT NOT NULL,
    confidence REAL NOT NULL,
    model_version TEXT,
    reviewed INTEGER DEFAULT 0,
    action_taken TEXT DEFAULT 'none',
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_smart_replies (
    id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    context_messages TEXT NOT NULL, -- JSON array of message IDs
    suggestions TEXT NOT NULL, -- JSON array of suggested replies
    model_used TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ai_summaries_channel ON ai_summaries(channel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_transcriptions_channel ON voice_transcriptions(channel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_moderation_flags_message ON ai_moderation_flags(message_id);