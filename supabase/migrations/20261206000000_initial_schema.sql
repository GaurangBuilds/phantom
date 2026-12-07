-- Phantom Discord Alternative - Complete Supabase Schema
-- Run this in Supabase SQL Editor to create all tables, RLS policies, and enable Realtime
-- Handles existing tables from initial Supabase setup gracefully

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Auto-update updated_at function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PROFILES (extends Supabase Auth)
-- ============================================
-- Supabase Auth creates profiles table automatically, add missing columns
DO $$
BEGIN
    -- Add missing columns to profiles if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'username') THEN
        ALTER TABLE profiles ADD COLUMN username TEXT UNIQUE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'display_name') THEN
        ALTER TABLE profiles ADD COLUMN display_name TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
        ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'status') THEN
        ALTER TABLE profiles ADD COLUMN status TEXT DEFAULT 'offline';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'custom_status') THEN
        ALTER TABLE profiles ADD COLUMN custom_status TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'theme') THEN
        ALTER TABLE profiles ADD COLUMN theme TEXT DEFAULT 'system';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'language') THEN
        ALTER TABLE profiles ADD COLUMN language TEXT DEFAULT 'en';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'created_at') THEN
        ALTER TABLE profiles ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'updated_at') THEN
        ALTER TABLE profiles ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
    END IF;
END $$;

-- Ensure username is NOT NULL after migration
UPDATE profiles SET username = 'user_' || substr(id::text, 1, 8) WHERE username IS NULL;
ALTER TABLE profiles ALTER COLUMN username SET NOT NULL;

-- Add updated_at trigger if not exists
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS: Users can read all profiles, but only update their own
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON profiles;
CREATE POLICY "Profiles are viewable by everyone"
    ON profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE USING (auth.uid() = id);

-- Enable Realtime for profiles (for presence/status)
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;

-- ============================================
-- USER SETTINGS (stored per user)
-- ============================================
CREATE TABLE IF NOT EXISTS user_settings (
    user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    overlay_config JSONB DEFAULT '{"enabled": true, "position": "top-right", "size": {"width": 320, "height": 480}, "click_through": false, "show_voice": true, "show_text": true, "opacity": 0.95}',
    startup BOOLEAN DEFAULT TRUE,
    hardware_acceleration BOOLEAN DEFAULT TRUE,
    cache_limit INT DEFAULT 1000,
    auto_clean_interval INT DEFAULT 3600,
    theme TEXT DEFAULT 'system',
    language TEXT DEFAULT 'en',
    notifications JSONB DEFAULT '{"enabled": true, "all_messages": false, "only_mentions": true, "none": false, "sounds": true, "sound_pack": "classic"}',
    keybinds JSONB DEFAULT '{"toggle_overlay": "Control+Shift+Backtick", "push_to_talk": "Control+Shift+M", "mute_mic": "Control+Shift+M", "deafen": "Control+Shift+D", "toggle_video": "Control+Shift+V", "toggle_screen_share": "Control+Shift+S"}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_user_settings_updated_at ON user_settings;
CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own settings" ON user_settings;
CREATE POLICY "Users can manage own settings"
    ON user_settings FOR ALL USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE user_settings;

-- ============================================
-- SERVERS (Guilds)
-- ============================================
CREATE TABLE IF NOT EXISTS servers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    icon_url TEXT,
    banner_url TEXT,
    owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    description TEXT,
    max_members INT DEFAULT 100,
    verification_level INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_servers_updated_at ON servers;
CREATE TRIGGER update_servers_updated_at
    BEFORE UPDATE ON servers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE servers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Servers viewable by members" ON servers;
CREATE POLICY "Servers viewable by members"
    ON servers FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = servers.id
            AND server_members.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Owner can update server" ON servers;
CREATE POLICY "Owner can update server"
    ON servers FOR UPDATE USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owner can delete server" ON servers;
CREATE POLICY "Owner can delete server"
    ON servers FOR DELETE USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Authenticated users can create servers" ON servers;
CREATE POLICY "Authenticated users can create servers"
    ON servers FOR INSERT WITH CHECK (auth.uid() = owner_id);

ALTER PUBLICATION supabase_realtime ADD TABLE servers;

-- ============================================
-- SERVER MEMBERS
-- ============================================
CREATE TABLE IF NOT EXISTS server_members (
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    nickname TEXT,
    roles UUID[] DEFAULT '{}',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (server_id, user_id)
);

ALTER TABLE server_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members viewable by server members" ON server_members;
CREATE POLICY "Members viewable by server members"
    ON server_members FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            WHERE sm.server_id = server_members.server_id
            AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can join servers (insert self)" ON server_members;
CREATE POLICY "Users can join servers (insert self)"
    ON server_members FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Members can update own nickname" ON server_members;
CREATE POLICY "Members can update own nickname"
    ON server_members FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Members can leave servers" ON server_members;
CREATE POLICY "Members can leave servers"
    ON server_members FOR DELETE USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE server_members;

-- ============================================
-- CHANNELS
-- ============================================
CREATE TABLE IF NOT EXISTS channels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type INT NOT NULL DEFAULT 0, -- 0=text, 1=voice, 2=category, 3=announcement, 4=forum, 5=stage
    topic TEXT,
    position INT DEFAULT 0,
    parent_id UUID REFERENCES channels(id) ON DELETE SET NULL,
    nsfw BOOLEAN DEFAULT FALSE,
    bitrate INT DEFAULT 64000,
    user_limit INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_channels_updated_at ON channels;
CREATE TRIGGER update_channels_updated_at
    BEFORE UPDATE ON channels
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_channels_server ON channels(server_id);
CREATE INDEX IF NOT EXISTS idx_channels_parent ON channels(parent_id);

ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Channels viewable by server members" ON channels;
CREATE POLICY "Channels viewable by server members"
    ON channels FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = channels.server_id
            AND server_members.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Server admins can manage channels" ON channels;
CREATE POLICY "Server admins can manage channels"
    ON channels FOR ALL USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = channels.server_id
            AND server_members.user_id = auth.uid()
            AND (server_members.roles @> (SELECT roles FROM servers WHERE id = channels.server_id AND owner_id = auth.uid())::UUID[]
                 OR server_members.server_id IN (SELECT id FROM servers WHERE owner_id = auth.uid()))
        )
    );

ALTER PUBLICATION supabase_realtime ADD TABLE channels;

-- ============================================
-- MESSAGES
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
    author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT,
    type INT DEFAULT 0, -- 0=default, 1=reply, 2=system, 3=voice_call
    reference_id UUID REFERENCES messages(id) ON DELETE SET NULL,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_channel_created ON messages(channel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_author ON messages(author_id);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Messages viewable by channel members" ON messages;
CREATE POLICY "Messages viewable by channel members"
    ON messages FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = messages.channel_id AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Members can send messages" ON messages;
CREATE POLICY "Members can send messages"
    ON messages FOR INSERT WITH CHECK (
        auth.uid() = author_id AND
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = messages.channel_id AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Authors can update own messages" ON messages;
CREATE POLICY "Authors can update own messages"
    ON messages FOR UPDATE USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authors can delete own messages" ON messages;
CREATE POLICY "Authors can delete own messages"
    ON messages FOR DELETE USING (auth.uid() = author_id);

ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- ============================================
-- MESSAGE ATTACHMENTS
-- ============================================
CREATE TABLE IF NOT EXISTS attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    size INT NOT NULL,
    content_type TEXT,
    width INT,
    height INT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Attachments viewable with message access" ON attachments;
CREATE POLICY "Attachments viewable with message access"
    ON attachments FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM messages m
            JOIN server_members sm ON sm.server_id = (
                SELECT server_id FROM channels WHERE id = m.channel_id
            )
            WHERE m.id = attachments.message_id AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Authors can manage attachments" ON attachments;
CREATE POLICY "Authors can manage attachments"
    ON attachments FOR ALL USING (
        EXISTS (
            SELECT 1 FROM messages
            WHERE messages.id = attachments.message_id
            AND messages.author_id = auth.uid()
        )
    );

ALTER PUBLICATION supabase_realtime ADD TABLE attachments;

-- ============================================
-- REACTIONS
-- ============================================
CREATE TABLE IF NOT EXISTS reactions (
    message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (message_id, user_id, emoji)
);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reactions viewable with message access" ON reactions;
CREATE POLICY "Reactions viewable with message access"
    ON reactions FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM messages m
            JOIN server_members sm ON sm.server_id = (
                SELECT server_id FROM channels WHERE id = m.channel_id
            )
            WHERE m.id = reactions.message_id AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Members can add reactions" ON reactions;
CREATE POLICY "Members can add reactions"
    ON reactions FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can remove own reactions" ON reactions;
CREATE POLICY "Users can remove own reactions"
    ON reactions FOR DELETE USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE reactions;

-- ============================================
-- DIRECT MESSAGE CHANNELS
-- ============================================
CREATE TABLE IF NOT EXISTS dm_channels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type INT DEFAULT 1, -- 1=DM, 3=Group DM
    name TEXT,
    icon_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dm_channels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "DM channels viewable by participants" ON dm_channels;
CREATE POLICY "DM channels viewable by participants"
    ON dm_channels FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM dm_participants
            WHERE dm_participants.channel_id = dm_channels.id
            AND dm_participants.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can create DM channels" ON dm_channels;
CREATE POLICY "Users can create DM channels"
    ON dm_channels FOR INSERT WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE dm_channels;

-- ============================================
-- DM PARTICIPANTS
-- ============================================
CREATE TABLE IF NOT EXISTS dm_participants (
    channel_id UUID REFERENCES dm_channels(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    PRIMARY KEY (channel_id, user_id)
);

ALTER TABLE dm_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants viewable by participants" ON dm_participants;
CREATE POLICY "Participants viewable by participants"
    ON dm_participants FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM dm_participants dp
            WHERE dp.channel_id = dm_participants.channel_id
            AND dp.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can add themselves to DMs" ON dm_participants;
CREATE POLICY "Users can add themselves to DMs"
    ON dm_participants FOR INSERT WITH CHECK (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE dm_participants;

-- ============================================
-- VOICE STATES
-- ============================================
CREATE TABLE IF NOT EXISTS voice_states (
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    deaf BOOLEAN DEFAULT FALSE,
    mute BOOLEAN DEFAULT FALSE,
    self_deaf BOOLEAN DEFAULT FALSE,
    self_mute BOOLEAN DEFAULT FALSE,
    self_video BOOLEAN DEFAULT FALSE,
    self_stream BOOLEAN DEFAULT FALSE,
    suppress BOOLEAN DEFAULT FALSE,
    speaking BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, channel_id)
);

ALTER TABLE voice_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Voice states viewable by server members" ON voice_states;
CREATE POLICY "Voice states viewable by server members"
    ON voice_states FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = voice_states.channel_id AND sm.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can manage own voice state" ON voice_states;
CREATE POLICY "Users can manage own voice state"
    ON voice_states FOR ALL USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE voice_states;

-- ============================================
-- CUSTOM EMOJIS
-- ============================================
CREATE TABLE IF NOT EXISTS custom_emojis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    animated BOOLEAN DEFAULT FALSE,
    roles UUID[] DEFAULT '{}',
    creator_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (server_id, name)
);

ALTER TABLE custom_emojis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Emojis viewable by server members" ON custom_emojis;
CREATE POLICY "Emojis viewable by server members"
    ON custom_emojis FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = custom_emojis.server_id
            AND server_members.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Server admins can manage emojis" ON custom_emojis;
CREATE POLICY "Server admins can manage emojis"
    ON custom_emojis FOR ALL USING (
        EXISTS (
            SELECT 1 FROM servers
            WHERE servers.id = custom_emojis.server_id
            AND servers.owner_id = auth.uid()
        )
    );

ALTER PUBLICATION supabase_realtime ADD TABLE custom_emojis;

-- ============================================
-- ROLES
-- ============================================
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color INT DEFAULT 0,
    hoist BOOLEAN DEFAULT FALSE,
    position INT DEFAULT 0,
    permissions BIGINT DEFAULT 0,
    managed BOOLEAN DEFAULT FALSE,
    mentionable BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Roles viewable by server members" ON roles;
CREATE POLICY "Roles viewable by server members"
    ON roles FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = roles.server_id
            AND server_members.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Server owner manages roles" ON roles;
CREATE POLICY "Server owner manages roles"
    ON roles FOR ALL USING (
        EXISTS (
            SELECT 1 FROM servers
            WHERE servers.id = roles.server_id
            AND servers.owner_id = auth.uid()
        )
    );

ALTER PUBLICATION supabase_realtime ADD TABLE roles;

-- ============================================
-- INVITES
-- ============================================
CREATE TABLE IF NOT EXISTS invites (
    code TEXT PRIMARY KEY,
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
    inviter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    max_uses INT DEFAULT 0,
    max_age INT DEFAULT 0, -- seconds, 0 = never expires
    temporary BOOLEAN DEFAULT FALSE,
    uses INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);

ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Invites viewable by server members" ON invites;
CREATE POLICY "Invites viewable by server members"
    ON invites FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = invites.server_id
            AND server_members.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Server members can create invites" ON invites;
CREATE POLICY "Server members can create invites"
    ON invites FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = invites.server_id
            AND server_members.user_id = auth.uid()
        )
    );

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Get server members with profiles
CREATE OR REPLACE FUNCTION get_server_members(server_uuid UUID)
RETURNS TABLE (
    user_id UUID,
    username TEXT,
    display_name TEXT,
    avatar_url TEXT,
    nickname TEXT,
    roles UUID[],
    joined_at TIMESTAMPTZ,
    status TEXT,
    custom_status TEXT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.username,
        p.display_name,
        p.avatar_url,
        sm.nickname,
        sm.roles,
        sm.joined_at,
        p.status,
        p.custom_status
    FROM server_members sm
    JOIN profiles p ON p.id = sm.user_id
    WHERE sm.server_id = server_uuid;
END;
$$;

-- Get channel messages with author info
CREATE OR REPLACE FUNCTION get_channel_messages(channel_uuid UUID, limit_count INT DEFAULT 50, before_timestamp TIMESTAMPTZ DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    channel_id UUID,
    author_id UUID,
    content TEXT,
    type INT,
    reference_id UUID,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    author_username TEXT,
    author_display_name TEXT,
    author_avatar_url TEXT,
    attachments JSONB,
    reactions JSONB
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        m.id,
        m.channel_id,
        m.author_id,
        m.content,
        m.type,
        m.reference_id,
        m.edited_at,
        m.created_at,
        p.username,
        p.display_name,
        p.avatar_url,
        COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                'id', a.id, 'filename', a.filename, 'url', a.url,
                'size', a.size, 'content_type', a.content_type,
                'width', a.width, 'height', a.height
            )) FROM attachments a WHERE a.message_id = m.id
        ), '[]') as attachments,
        COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                'emoji', r.emoji, 'count', cnt, 'me', r.user_id = auth.uid()
            )) FROM (
                SELECT emoji, COUNT(*) as cnt, MAX(user_id) as user_id
                FROM reactions WHERE message_id = m.id GROUP BY emoji
            ) r
        ), '[]') as reactions
    FROM messages m
    JOIN profiles p ON p.id = m.author_id
    WHERE m.channel_id = channel_uuid
    AND (before_timestamp IS NULL OR m.created_at < before_timestamp)
    ORDER BY m.created_at DESC
    LIMIT limit_count;
END;
$$;

-- Get DM channels for user with last message
CREATE OR REPLACE FUNCTION get_user_dm_channels()
RETURNS TABLE (
    id UUID,
    type INT,
    name TEXT,
    icon_url TEXT,
    created_at TIMESTAMPTZ,
    recipient_id UUID,
    recipient_username TEXT,
    recipient_display_name TEXT,
    recipient_avatar_url TEXT,
    recipient_status TEXT,
    last_message_id UUID,
    last_message_content TEXT,
    last_message_created_at TIMESTAMPTZ,
    unread_count INT
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        dc.id,
        dc.type,
        dc.name,
        dc.icon_url,
        dc.created_at,
        p.id,
        p.username,
        p.display_name,
        p.avatar_url,
        p.status,
        dc.last_message_id,
        m.content,
        m.created_at,
        COALESCE((
            SELECT COUNT(*) FROM messages m2
            WHERE m2.channel_id = dc.id
            AND m2.created_at > (
                SELECT COALESCE(MAX(m3.created_at), '1970-01-01'::TIMESTAMPTZ)
                FROM messages m3
                JOIN dm_participants dp ON dp.channel_id = dc.id
                WHERE dp.user_id = auth.uid()
            )
            AND m2.author_id != auth.uid()
        ), 0)
    FROM dm_channels dc
    JOIN dm_participants dp ON dp.channel_id = dc.id
    JOIN dm_participants dp2 ON dp2.channel_id = dc.id AND dp2.user_id != auth.uid()
    JOIN profiles p ON p.id = dp2.user_id
    LEFT JOIN messages m ON m.id = dc.last_message_id
    WHERE dp.user_id = auth.uid()
    ORDER BY dc.updated_at DESC NULLS LAST, dc.created_at DESC;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_server_members(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_channel_messages(UUID, INT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_dm_channels() TO authenticated;

-- ============================================
-- COMPLETION NOTICE
-- ============================================
-- Migration complete! All tables created with RLS and Realtime enabled.
-- Next steps (manual in Supabase Dashboard):
-- 1. Create Storage buckets: avatars, attachments, emojis, server-icons, server-banners
-- 2. Add Storage RLS policies
-- 3. Deploy Edge Functions: webrtc-signaling, push-notifications
-- 3. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local