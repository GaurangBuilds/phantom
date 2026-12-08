import {
  createClient,
  SupabaseClient,
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const SUPABASE_URL =
  process.env['NEXT_PUBLIC_SUPABASE_URL'] || process.env['VITE_SUPABASE_URL'] || '';
const SUPABASE_ANON_KEY =
  process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] || process.env['VITE_SUPABASE_ANON_KEY'] || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set'
  );
}

let supabaseInstance: SupabaseClient<any> | null = null;

export function getSupabaseClient(): SupabaseClient<any> {
  if (!supabaseInstance) {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage: {
          getItem: key => {
            if (typeof window !== 'undefined') {
              return window.localStorage.getItem(key);
            }
            return null;
          },
          setItem: (key, value) => {
            if (typeof window !== 'undefined') {
              window.localStorage.setItem(key, value);
            }
          },
          removeItem: key => {
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(key);
            }
          },
        },
      },
      realtime: {
        params: {
          eventsPerSecond: 100,
        },
      },
    });
  }
  return supabaseInstance;
}

export const supabase = getSupabaseClient();

export type { SupabaseClient, RealtimeChannel, RealtimePostgresChangesPayload };

export function createRealtimeChannel(channelName: string): RealtimeChannel {
  return supabase.channel(channelName, {
    config: {
      broadcast: { ack: true },
    },
  });
}

export function subscribeToMessages(
  channelId: string,
  onInsert: (
    payload: RealtimePostgresChangesPayload<Database['public']['Tables']['messages']['Row']>
  ) => void,
  onUpdate: (
    payload: RealtimePostgresChangesPayload<Database['public']['Tables']['messages']['Row']>
  ) => void,
  onDelete: (
    payload: RealtimePostgresChangesPayload<Database['public']['Tables']['messages']['Row']>
  ) => void
): RealtimeChannel {
  const channel = createRealtimeChannel(`messages:${channelId}`);

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${channelId}`,
      },
      onInsert
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${channelId}`,
      },
      onUpdate
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${channelId}`,
      },
      onDelete
    )
    .subscribe(status => {
      if (status !== 'SUBSCRIBED') {
        console.error(`Failed to subscribe to messages:${channelId}:`, status);
      }
    });

  return channel;
}

export function subscribeToVoiceStates(
  channelId: string,
  onChange: (
    payload: RealtimePostgresChangesPayload<Database['public']['Tables']['voice_states']['Row']>
  ) => void
): RealtimeChannel {
  const channel = createRealtimeChannel(`voice:${channelId}`);

  channel
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'voice_states',
        filter: `channel_id=eq.${channelId}`,
      },
      onChange
    )
    .subscribe();

  return channel;
}

export function subscribeToPresence(
  onJoin: (userId: string, presence: Record<string, any>) => void,
  onLeave: (userId: string, presence: Record<string, any>) => void,
  onSync: (presences: Record<string, Record<string, any>[]>) => void
): RealtimeChannel {
  const channel = supabase.channel('presence', {
    config: {
      broadcast: { ack: true },
    },
  });

  // Register presence callbacks BEFORE subscribe
  channel.on('presence', { event: 'join' }, ({ key, newPresences }) => {
    newPresences.forEach(p => onJoin(key, p));
  });

  channel.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
    leftPresences.forEach(p => onLeave(key, p));
  });

  channel.on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState();
    onSync(state);
  });

  // Subscribe after all callbacks are registered
  channel.subscribe(status => {
    if (status !== 'SUBSCRIBED') {
      console.error('Failed to subscribe to presence:', status);
    }
  });

  return channel;
}

export function trackPresence(
  channel: RealtimeChannel,
  userId: string,
  data: any
): RealtimeChannel {
  channel.track({ user_id: userId, ...data });
  return channel;
}

export function untrackPresence(channel: RealtimeChannel): void {
  channel.untrack();
}

export async function uploadFile(
  bucket: string,
  path: string,
  file: File | Blob,
  options?: { contentType?: string; upsert?: boolean }
): Promise<{ data: { path: string } | null; error: Error | null }> {
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: options?.contentType,
    upsert: options?.upsert ?? false,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function getPublicUrl(bucket: string, path: string): Promise<string> {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteFile(
  bucket: string,
  paths: string[]
): Promise<{ error: Error | null }> {
  const { error } = await supabase.storage.from(bucket).remove(paths);
  return { error: error ? new Error(error.message) : null };
}

export function createSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 3600
): Promise<{ data: { signedUrl: string } | null; error: Error | null }> {
  return supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
}

export async function callEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, any>,
  options?: { headers?: Record<string, string> }
): Promise<{ data: T | null; error: Error | null }> {
  const { data, error } = await supabase.functions.invoke<T>(functionName, {
    body,
    headers: options?.headers,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
}

export async function signUpWithEmail(email: string, password: string, username: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
    },
  });
  return { data, error };
}

export async function signInWithOAuth(provider: 'github' | 'google' | 'discord') {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  return { data, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

export async function getUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export function onAuthStateChange(callback: (event: string, session: any) => void) {
  return supabase.auth.onAuthStateChange(callback);
}

export async function resetPassword(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });
  return { data, error };
}

export async function updatePassword(password: string) {
  const { data, error } = await supabase.auth.updateUser({ password });
  return { data, error };
}

export async function updateProfile(updates: {
  username?: string;
  display_name?: string;
  avatar_url?: string;
}) {
  const { data, error } = await supabase.auth.updateUser({ data: updates });
  return { data, error };
}

// ============================================
// FRIEND SYSTEM API
// ============================================

export async function sendFriendRequest(receiverUsername: string, message?: string) {
  const { data, error } = await (supabase as any).rpc('send_friend_request', {
    receiver_username: receiverUsername,
    request_message: message || null,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function acceptFriendRequest(requestId: string) {
  const { data, error } = await (supabase as any).rpc('accept_friend_request', {
    request_id: requestId,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function declineFriendRequest(requestId: string) {
  const { data, error } = await (supabase as any).rpc('decline_friend_request', {
    request_id: requestId,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function cancelFriendRequest(requestId: string) {
  const { data, error } = await (supabase as any)
    .from('friend_requests')
    .delete()
    .eq('id', requestId)
    .eq('sender_id', (await supabase.auth.getUser()).data.user?.id);
  return { data, error: error ? new Error(error.message) : null };
}

export async function removeFriend(friendId: string) {
  const { data, error } = await (supabase as any)
    .from('friends')
    .delete()
    .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
    .eq('friend_id', friendId);
  return { data, error: error ? new Error(error.message) : null };
}

export async function getFriends() {
  const { data, error } = await (supabase as any).rpc('get_user_friends');
  return { data, error: error ? new Error(error.message) : null };
}

export async function getPendingFriendRequests() {
  const { data, error } = await (supabase as any).rpc('get_pending_friend_requests');
  return { data, error: error ? new Error(error.message) : null };
}

export async function getSentFriendRequests() {
  const { data, error } = await (supabase as any).rpc('get_sent_friend_requests');
  return { data, error: error ? new Error(error.message) : null };
}

export async function createDMWithFriend(friendId: string) {
  const { data, error } = await (supabase as any).rpc('create_dm_with_friend', {
    friend_uuid: friendId,
  });
  return { data, error: error ? new Error(error.message) : null };
}

export async function searchUsers(query: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, status')
    .ilike('username', `%${query}%`)
    .limit(10);
  return { data, error: error ? new Error(error.message) : null };
}

export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, status, custom_status, created_at')
    .eq('id', userId)
    .single();
  return { data, error: error ? new Error(error.message) : null };
}

// Subscribe to friend requests (real-time)
export async function subscribeToFriendRequests(
  onInsert: (payload: any) => void,
  onUpdate: (payload: any) => void,
  onDelete: (payload: any) => void
) {
  const user = await getUser();
  if (!user) throw new Error('User not authenticated');

  const channel = supabase.channel('friend_requests');

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'friend_requests',
        filter: `receiver_id=eq.${user.id}`,
      },
      onInsert
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'friend_requests',
        filter: `receiver_id=eq.${user.id}`,
      },
      onUpdate
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'friend_requests',
        filter: `sender_id=eq.${user.id}`,
      },
      onDelete
    )
    .subscribe();

  return channel;
}

// Subscribe to friends list changes
export async function subscribeToFriends(
  onInsert: (payload: any) => void,
  onDelete: (payload: any) => void
) {
  const user = await getUser();
  if (!user) throw new Error('User not authenticated');

  const channel = supabase.channel('friends');

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'friends',
        filter: `user_id=eq.${user.id}`,
      },
      onInsert
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'friends',
        filter: `user_id=eq.${user.id}`,
      },
      onDelete
    )
    .subscribe();

  return channel;
}
