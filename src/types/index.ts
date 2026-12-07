export interface User {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  status: UserStatus;
  custom_status: string | null;
  created_at: string;
  updated_at: string;
}

export type UserStatus = 'online' | 'idle' | 'dnd' | 'invisible' | 'offline';

export interface Server {
  id: string;
  name: string;
  icon_url: string | null;
  banner_url: string | null;
  owner_id: string;
  description: string | null;
  max_members: number;
  verification_level: number;
  created_at: string;
  updated_at: string;
  member_count?: number;
  my_role_ids?: string[];
  unread_count?: number;
}

export interface ServerMember {
  server_id: string;
  user_id: string;
  nickname: string | null;
  roles: string[];
  joined_at: string;
  user?: User;
}

export interface Channel {
  id: string;
  server_id: string | null;
  name: string;
  type: ChannelType;
  topic: string | null;
  position: number;
  parent_id: string | null;
  nsfw: boolean;
  bitrate: number;
  user_limit: number;
  created_at: string;
  last_message_id?: string;
  unread_count?: number;
  mention_count?: number;
  voiceStates?: VoiceState[];
  messages?: Message[];
}

export type ChannelType = 0 | 1 | 2 | 3 | 4 | 5 | 10 | 11 | 12 | 13 | 14 | 15;
export const ChannelType = {
  GUILD_TEXT: 0,
  DM: 1,
  GUILD_VOICE: 2,
  GROUP_DM: 3,
  GUILD_CATEGORY: 4,
  GUILD_ANNOUNCEMENT: 5,
  ANNOUNCEMENT_THREAD: 10,
  PUBLIC_THREAD: 11,
  PRIVATE_THREAD: 12,
  GUILD_STAGE_VOICE: 13,
  GUILD_DIRECTORY: 14,
  GUILD_FORUM: 15,
} as const;

export interface Message {
  id: string;
  channel_id: string;
  author_id: string;
  content: string;
  type: MessageType;
  reference_id: string | null;
  reference?: Message;
  edited_at: string | null;
  created_at: string;
  author?: User;
  attachments?: Attachment[];
  reactions?: Reaction[];
  mention_everyone?: boolean;
  mentions?: User[];
  mention_roles?: string[];
  pinned?: boolean;
  thread?: Channel;
}

export type MessageType =
  | 0  // DEFAULT
  | 1  // RECIPIENT_ADD
  | 2  // RECIPIENT_REMOVE
  | 3  // CALL
  | 4  // CHANNEL_NAME_CHANGE
  | 5  // CHANNEL_ICON_CHANGE
  | 6  // CHANNEL_PINNED_MESSAGE
  | 7  // USER_JOIN
  | 8  // GUILD_BOOST
  | 9  // GUILD_BOOST_TIER_1
  | 10 // GUILD_BOOST_TIER_2
  | 11 // GUILD_BOOST_TIER_3
  | 12 // CHANNEL_FOLLOW_ADD
  | 14 // GUILD_DISCOVERY_DISQUALIFIED
  | 15 // GUILD_DISCOVERY_REQUALIFIED
  | 16 // GUILD_DISCOVERY_GRACE_PERIOD_INITIAL_WARNING
  | 17 // GUILD_DISCOVERY_GRACE_PERIOD_FINAL_WARNING
  | 18 // THREAD_CREATED
  | 19 // REPLY
  | 20 // CHAT_INPUT_COMMAND
  | 21 // THREAD_STARTER_MESSAGE
  | 22 // GUILD_INVITE_REMINDER
  | 23 // CONTEXT_MENU_COMMAND
  | 24 // AUTO_MODERATION_ACTION;

export interface Attachment {
  id: string;
  message_id: string;
  filename: string;
  url: string;
  size: number;
  content_type: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

export interface Reaction {
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
  count?: number;
  me?: boolean;
}

export interface DMChannel {
  id: string;
  type: 1 | 3;
  name: string | null;
  icon_url: string | null;
  created_at: string;
  recipients?: User[];
  last_message_id?: string;
  unread_count?: number;
}

export interface VoiceState {
  user_id: string;
  channel_id: string;
  session_id: string;
  deaf: boolean;
  mute: boolean;
  self_deaf: boolean;
  self_mute: boolean;
  self_video: boolean;
  self_stream: boolean;
  suppress: boolean;
  speaking: boolean;
  joined_at: string;
  user?: User;
}

export interface VoiceUserState {
  user_id: string;
  username: string;
  avatar_url?: string;
  channel_id: string;
  session_id: string;
  deaf: boolean;
  mute: boolean;
  self_deaf: boolean;
  self_mute: boolean;
  self_video: boolean;
  self_stream: boolean;
  suppress: boolean;
  speaking: boolean;
  volume: number;
  joined_at: string;
}

export interface CustomEmoji {
  id: string;
  server_id: string;
  name: string;
  url: string;
  animated: boolean;
  roles: string[];
  creator_id: string;
  created_at: string;
}

export interface Role {
  id: string;
  server_id: string;
  name: string;
  color: number;
  hoist: boolean;
  position: number;
  permissions: bigint;
  managed: boolean;
  mentionable: boolean;
  created_at: string;
}

export interface Invite {
  code: string;
  server_id: string;
  channel_id: string;
  inviter_id: string | null;
  max_uses: number;
  max_age: number;
  temporary: boolean;
  uses: number;
  created_at: string;
  expires_at: string | null;
  server?: Server;
  channel?: Channel;
}

// ============================================
// FRIEND SYSTEM TYPES
// ============================================

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: FriendRequestStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
  sender?: User;
  receiver?: User;
}

export interface Friend {
  user_id: string;
  friend_id: string;
  created_at: string;
  friend?: User;
}

export interface FriendWithProfile extends Friend {
  friend: User;
}

export interface PendingFriendRequest {
  id: string;
  sender_id: string;
  sender_username: string;
  sender_display_name: string | null;
  sender_avatar_url: string | null;
  message: string | null;
  created_at: string;
  sender?: User;
}

export interface SentFriendRequest {
  id: string;
  receiver_id: string;
  receiver_username: string;
  receiver_display_name: string | null;
  receiver_avatar_url: string | null;
  status: FriendRequestStatus;
  created_at: string;
  receiver?: User;
}

// Add friend-request to notification types
export interface NotificationPayload {
  id: string;
  type: 'message' | 'mention' | 'voice-invite' | 'friend-request' | 'friend-request-accepted' | 'server-invite';
  title: string;
  body: string;
  icon?: string;
  channel_id?: string;
  server_id?: string;
  user_id?: string;
  timestamp: string;
  read: boolean;
}

export interface PresenceUpdate {
  user_id: string;
  status: UserStatus;
  activities: Activity[];
  client_status: ClientStatus;
}

export interface Activity {
  name: string;
  type: ActivityType;
  url?: string;
  created_at: number;
  timestamps?: ActivityTimestamps;
  application_id?: string;
  details?: string;
  state?: string;
  emoji?: ActivityEmoji;
  party?: ActivityParty;
  assets?: ActivityAssets;
  secrets?: ActivitySecrets;
  instance?: boolean;
  flags?: number;
  buttons?: string[];
}

export type ActivityType = 0 | 1 | 2 | 3 | 4 | 5;

export interface ActivityTimestamps {
  start?: number;
  end?: number;
}

export interface ActivityEmoji {
  name: string;
  id?: string;
  animated?: boolean;
}

export interface ActivityParty {
  id?: string;
  size?: [number, number];
}

export interface ActivityAssets {
  large_image?: string;
  large_text?: string;
  small_image?: string;
  small_text?: string;
}

export interface ActivitySecrets {
  join?: string;
  spectate?: string;
  match?: string;
}

export interface ClientStatus {
  desktop?: UserStatus;
  mobile?: UserStatus;
  web?: UserStatus;
}

export interface TypingIndicator {
  user_id: string;
  channel_id: string;
  server_id?: string;
  timestamp: number;
}

export interface WebRTCOffer {
  sdp: string;
  type: 'offer';
}

export interface WebRTCAnswer {
  sdp: string;
  type: 'answer';
}

export interface ICECandidate {
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
}

export interface WebRTCSignal {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave' | 'mute' | 'unmute' | 'video-on' | 'video-off' | 'screen-share-start' | 'screen-share-stop';
  from: string;
  to: string;
  channel_id: string;
  payload?: WebRTCOffer | WebRTCAnswer | ICECandidate | { muted: boolean } | { video: boolean };
}

export interface AppSettings {
  overlay: OverlayConfig;
  startup: boolean;
  hardware_acceleration: boolean;
  cache_limit: number;
  auto_clean_interval: number;
  theme: 'system' | 'dark' | 'light';
  language: string;
  notifications: NotificationSettings;
  keybinds: KeybindSettings;
}

export interface OverlayConfig {
  enabled: boolean;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  size: { width: number; height: number };
  click_through: boolean;
  show_voice: boolean;
  show_text: boolean;
  opacity: number;
}

export interface NotificationSettings {
  enabled: boolean;
  all_messages: boolean;
  only_mentions: boolean;
  none: boolean;
  sounds: boolean;
  sound_pack: 'classic' | 'minimal' | 'custom';
  dnd_schedule?: { start: string; end: string };
}

export interface KeybindSettings {
  toggle_overlay: string;
  push_to_talk: string;
  mute_mic: string;
  deafen: string;
  toggle_video: string;
  toggle_screen_share: string;
}

export interface CacheEntry<T> {
  key: string;
  data: T;
  timestamp: number;
  access_count: number;
  size: number;
}

export interface LRUCacheConfig {
  max_size: number;
  max_age: number;
  cleanup_interval: number;
}

export interface UpdateInfo {
  version: string;
  notes: string;
  pub_date: string;
  platform: 'windows' | 'darwin' | 'linux';
  url: string;
  signature: string;
}

export interface SupabaseConfig {
  url: string;
  anon_key: string;
}

export interface RealtimeChannelLike {
  subscribe: () => Promise<{ error: Error | null }>;
  unsubscribe: () => Promise<{ error: Error | null }>;
  on: (event: string, filter: object, callback: (payload: any) => void) => RealtimeChannelLike;
}

export type OptimisticUpdate<T> = {
  type: 'insert' | 'update' | 'delete';
  data: T;
  previousData?: T;
};

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
}

export interface FileUploadProgress {
  file_id: string;
  filename: string;
  progress: number;
  status: 'pending' | 'uploading' | 'complete' | 'error';
  error?: string;
}

export interface SearchResult {
  messages: Message[];
  users: User[];
  channels: Channel[];
  servers: Server[];
}

export interface EmojiData {
  unicode: string[];
  name: string;
  shortcodes: string[];
  category: string;
  subcategory: string;
}

export interface EmojiCategory {
  name: string;
  emojis: EmojiData[];
}

export type Theme = 'dark' | 'light' | 'system';
export type Language = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ko' | 'zh' | 'ru' | 'pt' | 'it';