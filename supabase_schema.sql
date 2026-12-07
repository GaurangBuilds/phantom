-- Phantom Discord Alternative - Complete Supabase Schema
-- Run this in Supabase SQL Editor to create all tables, RLS policies, and enable Realtime

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- PROFILES (extends Supabase Auth)
-- ============================================
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    status TEXT DEFAULT 'offline', -- online, idle, dnd, invisible, offline
    custom_status TEXT,
    theme TEXT DEFAULT 'system',
    language TEXT DEFAULT 'en',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS: Users can read all profiles, but only update their own
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
    ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE USING (auth.uid() = id);

-- Enable Realtime for profiles (for presence/status)
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;

-- ============================================
-- SERVERS (Guilds)
-- ============================================
CREATE TABLE servers (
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

CREATE TRIGGER update_servers_updated_at
    BEFORE UPDATE ON servers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE servers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Servers viewable by members"
    ON servers FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = servers.id
            AND server_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Owner can update server"
    ON servers FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete server"
    ON servers FOR DELETE USING (auth.uid() = owner_id);

CREATE POLICY "Authenticated users can create servers"
    ON servers FOR INSERT WITH CHECK (auth.uid() = owner_id);

ALTER PUBLICATION supabase_realtime ADD TABLE servers;

-- ============================================
-- SERVER MEMBERS
-- ============================================
CREATE TABLE server_members (
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    nickname TEXT,
    roles UUID[] DEFAULT '{}',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (server_id, user_id)
);

ALTER TABLE server_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members viewable by server members"
    ON server_members FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            WHERE sm.server_id = server_members.server_id
            AND sm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can join servers (insert self)"
    ON server_members FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can update own nickname"
    ON server_members FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Members can leave servers"
    ON server_members FOR DELETE USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE server_members;

-- ============================================
-- CHANNELS
-- ============================================
CREATE TABLE channels (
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

CREATE TRIGGER update_channels_updated_at
    BEFORE UPDATE ON channels
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_channels_server ON channels(server_id);
CREATE INDEX idx_channels_parent ON channels(parent_id);

ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Channels viewable by server members"
    ON channels FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = channels.server_id
            AND server_members.user_id = auth.uid()
        )
    );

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
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
    author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT,
    type INT DEFAULT 0, -- 0=default, 1=reply, 2=system, 3=voice_call
    reference_id UUID REFERENCES messages(id) ON DELETE SET NULL,
    edited_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_channel_created ON messages(channel_id, created_at DESC);
CREATE INDEX idx_messages_author ON messages(author_id);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Messages viewable by channel members"
    ON messages FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = messages.channel_id AND sm.user_id = auth.uid()
        )
    );

CREATE POLICY "Members can send messages"
    ON messages FOR INSERT WITH CHECK (
        auth.uid() = author_id AND
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = messages.channel_id AND sm.user_id = auth.uid()
        )
    );

CREATE POLICY "Authors can update own messages"
    ON messages FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete own messages"
    ON messages FOR DELETE USING (auth.uid() = author_id);

ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- ============================================
-- MESSAGE ATTACHMENTS
-- ============================================
CREATE TABLE attachments (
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
CREATE TABLE reactions (
    message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (message_id, user_id, emoji)
);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY "Members can add reactions"
    ON reactions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own reactions"
    ON reactions FOR DELETE USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE reactions;

-- ============================================
-- DIRECT MESSAGE CHANNELS
-- ============================================
CREATE TABLE dm_channels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type INT DEFAULT 1, -- 1=DM, 3=Group DM
    name TEXT,
    icon_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dm_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "DM channels viewable by participants"
    ON dm_channels FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM dm_participants
            WHERE dm_participants.channel_id = dm_channels.id
            AND dm_participants.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create DM channels"
    ON dm_channels FOR INSERT WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE dm_channels;

-- ============================================
-- DM PARTICIPANTS
-- ============================================
CREATE TABLE dm_participants (
    channel_id UUID REFERENCES dm_channels(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    PRIMARY KEY (channel_id, user_id)
);

ALTER TABLE dm_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants viewable by participants"
    ON dm_participants FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM dm_participants dp
            WHERE dp.channel_id = dm_participants.channel_id
            AND dp.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can add themselves to DMs"
    ON dm_participants FOR INSERT WITH CHECK (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE dm_participants;

-- ============================================
-- VOICE STATES
-- ============================================
CREATE TABLE voice_states (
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

CREATE POLICY "Voice states viewable by server members"
    ON voice_states FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members sm
            JOIN channels c ON c.server_id = sm.server_id
            WHERE c.id = voice_states.channel_id AND sm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage own voice state"
    ON voice_states FOR ALL USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE voice_states;

-- ============================================
-- CUSTOM EMOJIS
-- ============================================
CREATE TABLE custom_emojis (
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

CREATE POLICY "Emojis viewable by server members"
    ON custom_emojis FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = custom_emojis.server_id
            AND server_members.user_id = auth.uid()
        )
    );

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
CREATE TABLE roles (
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

CREATE POLICY "Roles viewable by server members"
    ON roles FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = roles.server_id
            AND server_members.user_id = auth.uid()
        )
    );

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
CREATE TABLE invites (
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

CREATE POLICY "Invites viewable by server members"
    ON invites FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = invites.server_id
            AND server_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Server members can create invites"
    ON invites FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM server_members
            WHERE server_members.server_id = invites.server_id
            AND server_members.user_id = auth.uid()
        )
    );

-- ============================================
-- USER SETTINGS (stored per user)
-- ============================================
CREATE TABLE user_settings (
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

CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own settings"
    ON user_settings FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- FRIEND SYSTEM
-- ============================================
CREATE TABLE friend_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending', -- pending, accepted, declined, blocked
    message TEXT, -- optional message with friend request
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (sender_id, receiver_id)
);

CREATE TRIGGER update_friend_requests_updated_at
    BEFORE UPDATE ON friend_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE friend_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own friend requests"
    ON friend_requests FOR SELECT USING (
        auth.uid() = sender_id OR auth.uid() = receiver_id
    );

CREATE POLICY "Users can send friend requests"
    ON friend_requests FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update received friend requests"
    ON friend_requests FOR UPDATE USING (auth.uid() = receiver_id);

CREATE POLICY "Users can cancel sent friend requests"
    ON friend_requests FOR DELETE USING (auth.uid() = sender_id);

ALTER PUBLICATION supabase_realtime ADD TABLE friend_requests;

CREATE TABLE friends (
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    friend_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, friend_id)
);

ALTER TABLE friends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own friends"
    ON friends FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add friends (after acceptance)"
    ON friends FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove friends"
    ON friends FOR DELETE USING (auth.uid() = user_id);

-- Symmetric index for efficient friend lookups
CREATE INDEX idx_friends_user ON friends(user_id);
CREATE INDEX idx_friends_friend ON friends(friend_id);
CREATE INDEX idx_friend_requests_sender ON friend_requests(sender_id);
CREATE INDEX idx_friend_requests_receiver ON friend_requests(receiver_id);
CREATE INDEX idx_friend_requests_status ON friend_requests(status);

ALTER PUBLICATION supabase_realtime ADD TABLE friends;

-- Helper function to get user's friends with full profile info
CREATE OR REPLACE FUNCTION get_user_friends()
RETURNS TABLE (
    user_id UUID,
    username TEXT,
    display_name TEXT,
    avatar_url TEXT,
    status TEXT,
    custom_status TEXT,
    friendship_created_at TIMESTAMPTZ
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.username,
        p.display_name,
        p.avatar_url,
        p.status,
        p.custom_status,
        f.created_at
    FROM friends f
    JOIN profiles p ON p.id = f.friend_id
    WHERE f.user_id = auth.uid()
    ORDER BY p.username;
END;
$$;

-- Helper function to get pending friend requests (received)
CREATE OR REPLACE FUNCTION get_pending_friend_requests()
RETURNS TABLE (
    id UUID,
    sender_id UUID,
    sender_username TEXT,
    sender_display_name TEXT,
    sender_avatar_url TEXT,
    message TEXT,
    created_at TIMESTAMPTZ
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        fr.id,
        p.id,
        p.username,
        p.display_name,
        p.avatar_url,
        fr.message,
        fr.created_at
    FROM friend_requests fr
    JOIN profiles p ON p.id = fr.sender_id
    WHERE fr.receiver_id = auth.uid()
    AND fr.status = 'pending'
    ORDER BY fr.created_at DESC;
END;
$$;

-- Helper function to get sent friend requests
CREATE OR REPLACE FUNCTION get_sent_friend_requests()
RETURNS TABLE (
    id UUID,
    receiver_id UUID,
    receiver_username TEXT,
    receiver_display_name TEXT,
    receiver_avatar_url TEXT,
    status TEXT,
    created_at TIMESTAMPTZ
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT
        fr.id,
        p.id,
        p.username,
        p.display_name,
        p.avatar_url,
        fr.status,
        fr.created_at
    FROM friend_requests fr
    JOIN profiles p ON p.id = fr.receiver_id
    WHERE fr.sender_id = auth.uid()
    ORDER BY fr.created_at DESC;
END;
$$;

-- Helper function to create DM channel with friend (or get existing)
CREATE OR REPLACE FUNCTION create_dm_with_friend(friend_uuid UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    dm_channel_id UUID;
    existing_channel_id UUID;
BEGIN
    -- Check if DM channel already exists between these two users
    SELECT dc.id INTO existing_channel_id
    FROM dm_channels dc
    JOIN dm_participants dp1 ON dp1.channel_id = dc.id
    JOIN dm_participants dp2 ON dp2.channel_id = dc.id
    WHERE dc.type = 1
    AND dp1.user_id = auth.uid()
    AND dp2.user_id = friend_uuid
    AND NOT EXISTS (
        SELECT 1 FROM dm_participants dp3
        WHERE dp3.channel_id = dc.id
        AND dp3.user_id NOT IN (auth.uid(), friend_uuid)
    );

    IF existing_channel_id IS NOT NULL THEN
        RETURN existing_channel_id;
    END IF;

    -- Create new DM channel
    INSERT INTO dm_channels (type, created_at)
    VALUES (1, NOW())
    RETURNING id INTO dm_channel_id;

    -- Add both users as participants
    INSERT INTO dm_participants (channel_id, user_id)
    VALUES (dm_channel_id, auth.uid()), (dm_channel_id, friend_uuid);

    RETURN dm_channel_id;
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_friends() TO authenticated;
GRANT EXECUTE ON FUNCTION get_pending_friend_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION get_sent_friend_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION create_dm_with_friend(UUID) TO authenticated;

-- ============================================
-- FRIEND SYSTEM RPC FUNCTIONS
-- ============================================

-- Send a friend request
CREATE OR REPLACE FUNCTION send_friend_request(receiver_username TEXT, request_message TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    sender_id UUID := auth.uid();
    receiver_id UUID;
    existing_request UUID;
    existing_friendship UUID;
BEGIN
    -- Get receiver ID
    SELECT id INTO receiver_id FROM profiles WHERE username = receiver_username;

    IF receiver_id IS NULL THEN
        RAISE EXCEPTION 'User not found: %', receiver_username;
    END IF;

    IF receiver_id = sender_id THEN
        RAISE EXCEPTION 'Cannot send friend request to yourself';
    END IF;

    -- Check if already friends
    SELECT id INTO existing_friendship
    FROM friends
    WHERE (user_id = sender_id AND friend_id = receiver_id)
       OR (user_id = receiver_id AND friend_id = sender_id);

    IF existing_friendship IS NOT NULL THEN
        RAISE EXCEPTION 'Already friends with this user';
    END IF;

    -- Check for existing pending request (either direction)
    SELECT id INTO existing_request
    FROM friend_requests
    WHERE (sender_id = sender_id AND receiver_id = receiver_id)
       OR (sender_id = receiver_id AND receiver_id = sender_id);

    IF existing_request IS NOT NULL THEN
        RAISE EXCEPTION 'Friend request already exists';
    END IF;

    -- Create friend request
    INSERT INTO friend_requests (sender_id, receiver_id, message, status)
    VALUES (sender_id, receiver_id, request_message, 'pending')
    RETURNING id INTO existing_request;

    RETURN existing_request;
END;
$$;

-- Accept a friend request
CREATE OR REPLACE FUNCTION accept_friend_request(request_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    current_user_id UUID := auth.uid();
    request_sender_id UUID;
    request_receiver_id UUID;
BEGIN
    -- Get request details
    SELECT sender_id, receiver_id INTO request_sender_id, request_receiver_id
    FROM friend_requests
    WHERE id = request_id;

    IF request_receiver_id != current_user_id THEN
        RAISE EXCEPTION 'Unauthorized: not the recipient of this request';
    END IF;

    -- Update request status
    UPDATE friend_requests
    SET status = 'accepted', updated_at = NOW()
    WHERE id = request_id;

    -- Create bidirectional friendship
    INSERT INTO friends (user_id, friend_id)
    VALUES (request_sender_id, request_receiver_id), (request_receiver_id, request_sender_id)
    ON CONFLICT DO NOTHING;
END;
$$;

-- Decline a friend request
CREATE OR REPLACE FUNCTION decline_friend_request(request_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    current_user_id UUID := auth.uid();
    request_receiver_id UUID;
BEGIN
    -- Get request details
    SELECT receiver_id INTO request_receiver_id
    FROM friend_requests
    WHERE id = request_id;

    IF request_receiver_id != current_user_id THEN
        RAISE EXCEPTION 'Unauthorized: not the recipient of this request';
    END IF;

    -- Update request status
    UPDATE friend_requests
    SET status = 'declined', updated_at = NOW()
    WHERE id = request_id;
END;
$$;

-- Block a user (declines any pending request and prevents future requests)
CREATE OR REPLACE FUNCTION block_user(target_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    current_user_id UUID := auth.uid();
BEGIN
    IF target_user_id = current_user_id THEN
        RAISE EXCEPTION 'Cannot block yourself';
    END IF;

    -- Remove any existing friendship
    DELETE FROM friends
    WHERE (user_id = current_user_id AND friend_id = target_user_id)
       OR (user_id = target_user_id AND friend_id = current_user_id);

    -- Decline any pending requests
    UPDATE friend_requests
    SET status = 'blocked', updated_at = NOW()
    WHERE (sender_id = current_user_id AND receiver_id = target_user_id)
       OR (sender_id = target_user_id AND receiver_id = current_user_id);

    -- Create blocked status to prevent future requests
    INSERT INTO friend_requests (sender_id, receiver_id, status)
    VALUES (current_user_id, target_user_id, 'blocked')
    ON CONFLICT (sender_id, receiver_id) DO UPDATE SET status = 'blocked', updated_at = NOW();
END;
$$;

-- Unblock a user
CREATE OR REPLACE FUNCTION unblock_user(target_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    current_user_id UUID := auth.uid();
BEGIN
    -- Remove block status
    DELETE FROM friend_requests
    WHERE (sender_id = current_user_id AND receiver_id = target_user_id AND status = 'blocked')
       OR (sender_id = target_user_id AND receiver_id = current_user_id AND status = 'blocked');
END;
$$;

GRANT EXECUTE ON FUNCTION send_friend_request(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION accept_friend_request(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION decline_friend_request(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION block_user(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION unblock_user(UUID) TO authenticated;

-- ============================================
-- STORAGE BUCKETS (create via SQL or Supabase Dashboard)
-- ============================================
-- Run these in Supabase Dashboard > Storage or use the Storage API:
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES
--   ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
--   ('attachments', 'attachments', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/ogg', 'application/pdf', 'application/zip']),
--   ('emojis', 'emojis', true, 1048576, ARRAY['image/gif', 'image/png', 'image/webp']),
--   ('server-icons', 'server-icons', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
--   ('server-banners', 'server-banners', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

-- Storage RLS Policies (run after creating buckets):
-- CREATE POLICY "Public avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
-- CREATE POLICY "Authenticated upload avatars" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');
-- CREATE POLICY "Users can update own avatars" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid() = (storage.foldername(name))[1]::uuid);
-- CREATE POLICY "Public attachments" ON storage.objects FOR SELECT USING (bucket_id = 'attachments');
-- CREATE POLICY "Authenticated upload attachments" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attachments' AND auth.role() = 'authenticated');
-- CREATE POLICY "Users can update own attachments" ON storage.objects FOR UPDATE USING (bucket_id = 'attachments' AND auth.uid() = (storage.foldername(name))[1]::uuid);

-- ============================================
-- EDGE FUNCTIONS (create via Supabase Dashboard)
-- ============================================
-- Required Edge Functions:
-- 1. webrtc-signaling - STUN/TURN credentials, ICE relay
-- 2. push-notifications - Web Push + Native Push
-- 3. image-optimize - Avatar/attachment optimization
-- 4. emoji-proxy - Twemoji CDN caching
-- 5. rtc-relay - WebRTC signaling for voice/video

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
-- INITIAL DATA / DEFAULTS
-- ============================================

-- Create default role permissions (bitwise)
-- Permissions: 1=Create Instant Invite, 2=Kick Members, 4=Ban Members, 8=Administrator,
-- 16=Manage Channels, 32=Manage Server, 64=Add Reactions, 128=View Audit Log,
-- 256=Priority Speaker, 512=Stream, 1024=View Channel, 2048=Send Messages,
-- 4096=Send TTS Messages, 8192=Manage Messages, 16384=Embed Links,
-- 32768=Attach Files, 65536=Read Message History, 131072=Mention Everyone,
-- 262144=Use External Emojis, 524288=View Server Insights, 1048576=Connect,
-- 2097152=Speak, 4194304=Mute Members, 8388608=Deafen Members,
-- 16777216=Move Members, 33554432=Use Voice Activity, 67108864=Change Nickname,
-- 134217728=Manage Nicknames, 268435456=Manage Roles, 536870912=Manage Webhooks,
-- 1073741824=Manage Emojis

-- ============================================
-- COMPLETION NOTICE
-- ============================================
-- Schema migration complete!
-- Next steps:
-- 1. Run this SQL in Supabase SQL Editor
-- 2. Create Storage buckets in Supabase Dashboard
-- 3. Deploy Edge Functions
-- 3. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env
-- 4. Remove local backend code from src-tauri/
-- 5. Update package.json scripts
-- 6. Build and test