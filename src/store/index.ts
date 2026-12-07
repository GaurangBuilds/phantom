import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  User,
  Server,
  Channel,
  Message,
  DMChannel,
  VoiceState as VoiceStateType,
  VoiceUserState,
  CustomEmoji,
  Role,
  AppSettings,
  OverlayConfig,
  NotificationSettings,
  KeybindSettings,
  UserStatus,
  TypingIndicator,
  PresenceUpdate,
  FriendWithProfile,
  PendingFriendRequest,
  SentFriendRequest,
} from '@/types';

export type { VoiceUserState };

interface AuthState {
  user: User | null;
  session: any | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setSession: (session: any | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      session: null,
      isLoading: true,
      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      setLoading: (isLoading) => set({ isLoading }),
      logout: () => set({ user: null, session: null }),
    }),
    {
      name: 'phantom-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user, session: state.session }),
    }
  )
);

interface ServerState {
  servers: Server[];
  currentServerId: string | null;
  currentChannelId: string | null;
  currentDMId: string | null;
  channels: Map<string, Channel[]>;
  serverMembers: Map<string, Map<string, any>>;
  roles: Map<string, Role[]>;
  customEmojis: Map<string, CustomEmoji[]>;
  setServers: (servers: Server[]) => void;
  addServer: (server: Server) => void;
  updateServer: (serverId: string, updates: Partial<Server>) => void;
  removeServer: (serverId: string) => void;
  setCurrentServer: (serverId: string | null) => void;
  setCurrentChannel: (channelId: string | null) => void;
  setCurrentDM: (dmId: string | null) => void;
  setChannels: (serverId: string, channels: Channel[]) => void;
  addChannel: (serverId: string, channel: Channel) => void;
  updateChannel: (serverId: string, channelId: string, updates: Partial<Channel>) => void;
  removeChannel: (serverId: string, channelId: string) => void;
  reorderChannels: (serverId: string, channels: Channel[]) => void;
  setServerMembers: (serverId: string, members: Map<string, any>) => void;
  addServerMember: (serverId: string, member: any) => void;
  updateServerMember: (serverId: string, userId: string, updates: any) => void;
  removeServerMember: (serverId: string, userId: string) => void;
  setRoles: (serverId: string, roles: Role[]) => void;
  setCustomEmojis: (serverId: string, emojis: CustomEmoji[]) => void;
}

export const useServerStore = create<ServerState>()(
  persist(
    (set, get) => ({
      servers: [],
      currentServerId: null,
      currentChannelId: null,
      currentDMId: null,
      channels: new Map(),
      serverMembers: new Map(),
      roles: new Map(),
      customEmojis: new Map(),

      setServers: (servers) => set({ servers }),
      addServer: (server) => set((state) => ({ servers: [server, ...state.servers] })),
      updateServer: (serverId, updates) =>
        set((state) => ({
          servers: state.servers.map((s) => (s.id === serverId ? { ...s, ...updates } : s)),
        })),
      removeServer: (serverId) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          newChannels.delete(serverId);
          const newMembers = new Map(state.serverMembers);
          newMembers.delete(serverId);
          const newRoles = new Map(state.roles);
          newRoles.delete(serverId);
          const newEmojis = new Map(state.customEmojis);
          newEmojis.delete(serverId);
          return {
            servers: state.servers.filter((s) => s.id !== serverId),
            channels: newChannels,
            serverMembers: newMembers,
            roles: newRoles,
            customEmojis: newEmojis,
            currentServerId: state.currentServerId === serverId ? null : state.currentServerId,
          };
        }),

      setCurrentServer: (serverId) => set({ currentServerId: serverId }),
      setCurrentChannel: (channelId) => set({ currentChannelId: channelId }),
      setCurrentDM: (dmId) => set({ currentDMId: dmId }),

      setChannels: (serverId, channels) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          newChannels.set(serverId, channels);
          return { channels: newChannels };
        }),

      addChannel: (serverId, channel) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          const existing = newChannels.get(serverId) || [];
          newChannels.set(serverId, [...existing, channel].sort((a, b) => a.position - b.position));
          return { channels: newChannels };
        }),

      updateChannel: (serverId, channelId, updates) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          const existing = newChannels.get(serverId) || [];
          newChannels.set(
            serverId,
            existing.map((c) => (c.id === channelId ? { ...c, ...updates } : c))
          );
          return { channels: newChannels };
        }),

      removeChannel: (serverId, channelId) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          const existing = newChannels.get(serverId) || [];
          newChannels.set(serverId, existing.filter((c) => c.id !== channelId));
          return { channels: newChannels };
        }),

      reorderChannels: (serverId, channels) =>
        set((state) => {
          const newChannels = new Map(state.channels);
          newChannels.set(serverId, channels);
          return { channels: newChannels };
        }),

      setServerMembers: (serverId, members) =>
        set((state) => {
          const newMembers = new Map(state.serverMembers);
          newMembers.set(serverId, members);
          return { serverMembers: newMembers };
        }),

      addServerMember: (serverId, member) =>
        set((state) => {
          const newMembers = new Map(state.serverMembers);
          const existing = newMembers.get(serverId) || new Map();
          existing.set(member.user_id, member);
          newMembers.set(serverId, existing);
          return { serverMembers: newMembers };
        }),

      updateServerMember: (serverId, userId, updates) =>
        set((state) => {
          const newMembers = new Map(state.serverMembers);
          const existing = newMembers.get(serverId);
          if (existing) {
            const updated = new Map(existing);
            updated.set(userId, { ...existing.get(userId), ...updates });
            newMembers.set(serverId, updated);
          }
          return { serverMembers: newMembers };
        }),

      removeServerMember: (serverId, userId) =>
        set((state) => {
          const newMembers = new Map(state.serverMembers);
          const existing = newMembers.get(serverId);
          if (existing) {
            const updated = new Map(existing);
            updated.delete(userId);
            newMembers.set(serverId, updated);
          }
          return { serverMembers: newMembers };
        }),

      setRoles: (serverId, roles) =>
        set((state) => {
          const newRoles = new Map(state.roles);
          newRoles.set(serverId, roles);
          return { roles: newRoles };
        }),

      setCustomEmojis: (serverId, emojis) =>
        set((state) => {
          const newEmojis = new Map(state.customEmojis);
          newEmojis.set(serverId, emojis);
          return { customEmojis: newEmojis };
        }),
    }),
    {
      name: 'phantom-servers',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        servers: state.servers,
        currentServerId: state.currentServerId,
        currentChannelId: state.currentChannelId,
      }),
    }
  )
);

interface MessageState {
  messages: Map<string, Message[]>;
  messageCache: Map<string, Message>;
  optimisticMessages: Map<string, Message>;
  typingUsers: Map<string, TypingIndicator[]>;
  unreadCounts: Map<string, number>;
  mentionCounts: Map<string, number>;
  setMessages: (channelId: string, messages: Message[]) => void;
  prependMessages: (channelId: string, messages: Message[]) => void;
  appendMessages: (channelId: string, messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (channelId: string, messageId: string, updates: Partial<Message>) => void;
  deleteMessage: (channelId: string, messageId: string) => void;
  addOptimisticMessage: (message: Message) => void;
  confirmOptimisticMessage: (tempId: string, realMessage: Message) => void;
  removeOptimisticMessage: (tempId: string) => void;
  setTypingUsers: (channelId: string, users: TypingIndicator[]) => void;
  addTypingUser: (channelId: string, user: TypingIndicator) => void;
  removeTypingUser: (channelId: string, userId: string) => void;
  setUnreadCount: (channelId: string, count: number) => void;
  incrementUnreadCount: (channelId: string) => void;
  clearUnreadCount: (channelId: string) => void;
  setMentionCount: (channelId: string, count: number) => void;
  clearCache: () => void;
  pruneCache: (channelId: string, maxMessages: number) => void;
}

export const useMessageStore = create<MessageState>()(
  persist(
    (set, get) => ({
      messages: new Map(),
      messageCache: new Map(),
      optimisticMessages: new Map(),
      typingUsers: new Map(),
      unreadCounts: new Map(),
      mentionCounts: new Map(),

      setMessages: (channelId, messages) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          newMessages.set(channelId, messages);
          const newCache = new Map(state.messageCache);
          messages.forEach((m) => newCache.set(m.id, m));
          return { messages: newMessages, messageCache: newCache };
        }),

      prependMessages: (channelId, messages) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(channelId) || [];
          newMessages.set(channelId, [...messages, ...existing]);
          const newCache = new Map(state.messageCache);
          messages.forEach((m) => newCache.set(m.id, m));
          return { messages: newMessages, messageCache: newCache };
        }),

      appendMessages: (channelId, messages) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(channelId) || [];
          newMessages.set(channelId, [...existing, ...messages]);
          const newCache = new Map(state.messageCache);
          messages.forEach((m) => newCache.set(m.id, m));
          return { messages: newMessages, messageCache: newCache };
        }),

      addMessage: (message) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(message.channel_id) || [];
          if (!existing.find((m) => m.id === message.id)) {
            newMessages.set(message.channel_id, [message, ...existing]);
          }
          const newCache = new Map(state.messageCache);
          newCache.set(message.id, message);
          return { messages: newMessages, messageCache: newCache };
        }),

      updateMessage: (channelId, messageId, updates) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(channelId) || [];
          newMessages.set(
            channelId,
            existing.map((m) => (m.id === messageId ? { ...m, ...updates } : m))
          );
          const newCache = new Map(state.messageCache);
          const cached = newCache.get(messageId);
          if (cached) newCache.set(messageId, { ...cached, ...updates });
          return { messages: newMessages, messageCache: newCache };
        }),

      deleteMessage: (channelId, messageId) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(channelId) || [];
          newMessages.set(channelId, existing.filter((m) => m.id !== messageId));
          const newCache = new Map(state.messageCache);
          newCache.delete(messageId);
          return { messages: newMessages, messageCache: newCache };
        }),

      addOptimisticMessage: (message) =>
        set((state) => {
          const newOptimistic = new Map(state.optimisticMessages);
          newOptimistic.set(message.id, message);
          return { optimisticMessages: newOptimistic };
        }),

      confirmOptimisticMessage: (tempId, realMessage) =>
        set((state) => {
          const newOptimistic = new Map(state.optimisticMessages);
          newOptimistic.delete(tempId);
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(realMessage.channel_id) || [];
          const filtered = existing.filter((m) => m.id !== tempId);
          newMessages.set(realMessage.channel_id, [realMessage, ...filtered]);
          const newCache = new Map(state.messageCache);
          newCache.set(realMessage.id, realMessage);
          return { optimisticMessages: newOptimistic, messages: newMessages, messageCache: newCache };
        }),

      removeOptimisticMessage: (tempId) =>
        set((state) => {
          const newOptimistic = new Map(state.optimisticMessages);
          newOptimistic.delete(tempId);
          return { optimisticMessages: newOptimistic };
        }),

      setTypingUsers: (channelId, users) =>
        set((state) => {
          const newTyping = new Map(state.typingUsers);
          newTyping.set(channelId, users);
          return { typingUsers: newTyping };
        }),

      addTypingUser: (channelId, user) =>
        set((state) => {
          const newTyping = new Map(state.typingUsers);
          const existing = newTyping.get(channelId) || [];
          if (!existing.find((u) => u.user_id === user.user_id)) {
            newTyping.set(channelId, [...existing, user]);
          }
          return { typingUsers: newTyping };
        }),

      removeTypingUser: (channelId, userId) =>
        set((state) => {
          const newTyping = new Map(state.typingUsers);
          const existing = newTyping.get(channelId) || [];
          newTyping.set(channelId, existing.filter((u) => u.user_id !== userId));
          return { typingUsers: newTyping };
        }),

      setUnreadCount: (channelId, count) =>
        set((state) => {
          const newUnread = new Map(state.unreadCounts);
          newUnread.set(channelId, count);
          return { unreadCounts: newUnread };
        }),

      incrementUnreadCount: (channelId) =>
        set((state) => {
          const newUnread = new Map(state.unreadCounts);
          const current = newUnread.get(channelId) || 0;
          newUnread.set(channelId, current + 1);
          return { unreadCounts: newUnread };
        }),

      clearUnreadCount: (channelId) =>
        set((state) => {
          const newUnread = new Map(state.unreadCounts);
          newUnread.set(channelId, 0);
          return { unreadCounts: newUnread };
        }),

      setMentionCount: (channelId, count) =>
        set((state) => {
          const newMentions = new Map(state.mentionCounts);
          newMentions.set(channelId, count);
          return { mentionCounts: newMentions };
        }),

      clearCache: () =>
        set({ messages: new Map(), messageCache: new Map(), optimisticMessages: new Map() }),

      pruneCache: (channelId, maxMessages) =>
        set((state) => {
          const newMessages = new Map(state.messages);
          const existing = newMessages.get(channelId);
          if (existing && existing.length > maxMessages) {
            const toKeep = existing.slice(0, maxMessages);
            const toRemove = existing.slice(maxMessages);
            newMessages.set(channelId, toKeep);
            const newCache = new Map(state.messageCache);
            toRemove.forEach((m) => newCache.delete(m.id));
            return { messages: newMessages, messageCache: newCache };
          }
          return state;
        }),
    }),
    {
      name: 'phantom-messages',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        unreadCounts: Object.fromEntries(state.unreadCounts),
        mentionCounts: Object.fromEntries(state.mentionCounts),
      }),
    }
  )
);

interface DMState {
  dmChannels: DMChannel[];
  currentDMId: string | null;
  setDMChannels: (channels: DMChannel[]) => void;
  addDMChannel: (channel: DMChannel) => void;
  updateDMChannel: (channelId: string, updates: Partial<DMChannel>) => void;
  removeDMChannel: (channelId: string) => void;
  setCurrentDM: (channelId: string | null) => void;
}

export const useDMStore = create<DMState>()(
  persist(
    (set) => ({
      dmChannels: [],
      currentDMId: null,
      setDMChannels: (dmChannels) => set({ dmChannels }),
      addDMChannel: (channel) => set((state) => ({ dmChannels: [channel, ...state.dmChannels] })),
      updateDMChannel: (channelId, updates) =>
        set((state) => ({
          dmChannels: state.dmChannels.map((c) => (c.id === channelId ? { ...c, ...updates } : c)),
        })),
      removeDMChannel: (channelId) =>
        set((state) => ({
          dmChannels: state.dmChannels.filter((c) => c.id !== channelId),
          currentDMId: state.currentDMId === channelId ? null : state.currentDMId,
        })),
      setCurrentDM: (channelId) => set({ currentDMId: channelId }),
    }),
    {
      name: 'phantom-dms',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ currentDMId: state.currentDMId }),
    }
  )
);

interface VoiceState {
  connected: boolean;
  currentChannelId: string | null;
  sessionId: string | null;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  peerConnections: Map<string, RTCPeerConnection>;
  selfMute: boolean;
  selfDeaf: boolean;
  selfVideo: boolean;
  selfStream: boolean;
  inputVolume: number;
  outputVolume: number;
  selectedInputDevice: string | null;
  selectedOutputDevice: string | null;
  selectedVideoDevice: string | null;
  voiceStates: Map<string, VoiceUserState>;
  audioInputs: MediaDeviceInfo[];
  audioOutputs: MediaDeviceInfo[];
  videoInputs: MediaDeviceInfo[];
  setConnected: (connected: boolean) => void;
  setCurrentChannel: (channelId: string | null) => void;
  setSessionId: (sessionId: string | null) => void;
  setLocalStream: (stream: MediaStream | null) => void;
  addRemoteStream: (userId: string, stream: MediaStream) => void;
  removeRemoteStream: (userId: string) => void;
  addPeerConnection: (userId: string, pc: RTCPeerConnection) => void;
  removePeerConnection: (userId: string) => void;
  setSelfMute: (mute: boolean) => void;
  setSelfDeaf: (deaf: boolean) => void;
  toggleMute: () => void;
  toggleDeaf: () => void;
  toggleVideo: () => void;
  toggleScreenShare: () => void;
  setSelfVideo: (video: boolean) => void;
  setSelfStream: (stream: boolean) => void;
  setInputVolume: (volume: number) => void;
  setOutputVolume: (volume: number) => void;
  setSelectedInputDevice: (deviceId: string | null) => void;
  setSelectedOutputDevice: (deviceId: string | null) => void;
  setSelectedVideoDevice: (deviceId: string | null) => void;
  updateVoiceState: (userId: string, state: VoiceUserState) => void;
  removeVoiceState: (userId: string) => void;
  clearVoiceState: () => void;
  startLocalStream: () => Promise<void>;
  stopLocalStream: () => void;
  setAudioInputs: (devices: MediaDeviceInfo[]) => void;
  setAudioOutputs: (devices: MediaDeviceInfo[]) => void;
  setVideoInputs: (devices: MediaDeviceInfo[]) => void;
}

export const useVoiceStore = create<VoiceState>((set) => ({
  connected: false,
  currentChannelId: null,
  sessionId: null,
  localStream: null,
  remoteStreams: new Map(),
  peerConnections: new Map(),
  selfMute: false,
  selfDeaf: false,
  selfVideo: false,
  selfStream: false,
  inputVolume: 1,
  outputVolume: 1,
  selectedInputDevice: null,
  selectedOutputDevice: null,
  selectedVideoDevice: null,
  voiceStates: new Map(),
  audioInputs: [],
  audioOutputs: [],
  videoInputs: [],

  setConnected: (connected) => set({ connected }),
  setCurrentChannel: (currentChannelId) => set({ currentChannelId }),
  setSessionId: (sessionId) => set({ sessionId }),
  setLocalStream: (localStream) => set({ localStream }),
  addRemoteStream: (userId, stream) =>
    set((state) => {
      const newStreams = new Map(state.remoteStreams);
      newStreams.set(userId, stream);
      return { remoteStreams: newStreams };
    }),
  removeRemoteStream: (userId) =>
    set((state) => {
      const newStreams = new Map(state.remoteStreams);
      newStreams.delete(userId);
      return { remoteStreams: newStreams };
    }),
  addPeerConnection: (userId, pc) =>
    set((state) => {
      const newPeers = new Map(state.peerConnections);
      newPeers.set(userId, pc);
      return { peerConnections: newPeers };
    }),
  removePeerConnection: (userId) =>
    set((state) => {
      const newPeers = new Map(state.peerConnections);
      newPeers.delete(userId);
      return { peerConnections: newPeers };
    }),
  setSelfMute: (selfMute) => set({ selfMute }),
  setSelfDeaf: (selfDeaf) => set({ selfDeaf }),
  toggleMute: () => set((state) => ({ selfMute: !state.selfMute })),
  toggleDeaf: () => set((state) => ({ selfDeaf: !state.selfDeaf })),
  toggleVideo: () => set((state) => ({ selfVideo: !state.selfVideo })),
  toggleScreenShare: () => set((state) => ({ selfStream: !state.selfStream })),
  setSelfVideo: (selfVideo) => set({ selfVideo }),
  setSelfStream: (selfStream) => set({ selfStream }),
  setInputVolume: (inputVolume) => set({ inputVolume }),
  setOutputVolume: (outputVolume) => set({ outputVolume }),
  setSelectedInputDevice: (selectedInputDevice) => set({ selectedInputDevice }),
  setSelectedOutputDevice: (selectedOutputDevice) => set({ selectedOutputDevice }),
  setSelectedVideoDevice: (selectedVideoDevice) => set({ selectedVideoDevice }),
  updateVoiceState: (userId, state) =>
    set((s) => {
      const newStates = new Map(s.voiceStates);
      newStates.set(userId, state);
      return { voiceStates: newStates };
    }),
  removeVoiceState: (userId) =>
    set((s) => {
      const newStates = new Map(s.voiceStates);
      newStates.delete(userId);
      return { voiceStates: newStates };
    }),
  clearVoiceState: () =>
    set({
      connected: false,
      currentChannelId: null,
      sessionId: null,
      localStream: null,
      remoteStreams: new Map(),
      peerConnections: new Map(),
      selfMute: false,
      selfDeaf: false,
      selfVideo: false,
      selfStream: false,
      voiceStates: new Map(),
    }),
  startLocalStream: async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
    set({ localStream: stream, connected: true });
  },
  stopLocalStream: () => {
    set((state) => {
      state.localStream?.getTracks().forEach((track) => track.stop());
      return { localStream: null, connected: false };
    });
  },
  setAudioInputs: (devices: MediaDeviceInfo[]) => set({ audioInputs: devices }),
  setAudioOutputs: (devices: MediaDeviceInfo[]) => set({ audioOutputs: devices }),
  setVideoInputs: (devices: MediaDeviceInfo[]) => set({ videoInputs: devices }),
})
);

interface UIState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  rightSidebarOpen: boolean;
  rightSidebarWidth: number;
  overlayOpen: boolean;
  overlayConfig: OverlayConfig;
  settingsOpen: boolean;
  activeModal: string | null;
  theme: 'dark' | 'light' | 'system';
  notifications: NotificationSettings;
  keybinds: KeybindSettings;
  searchQuery: string;
  searchResults: any[];
  commandPaletteOpen: boolean;
  emojiPickerOpen: boolean;
  emojiPickerPosition: { x: number; y: number } | null;
  contextMenu: { x: number; y: number; type: string; data: any } | null;
  toasts: Array<{ id: string; message: string; type: 'info' | 'success' | 'warning' | 'error'; duration?: number }>;
  setSidebarOpen: (open: boolean) => void;
  setSidebarWidth: (width: number) => void;
  setRightSidebarOpen: (open: boolean) => void;
  setRightSidebarWidth: (width: number) => void;
  setOverlayOpen: (open: boolean) => void;
  setOverlayConfig: (config: Partial<OverlayConfig>) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveModal: (modal: string | null) => void;
  setTheme: (theme: 'dark' | 'light' | 'system') => void;
  setNotifications: (notifications: Partial<NotificationSettings>) => void;
  setKeybinds: (keybinds: Partial<KeybindSettings>) => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (results: any[]) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setEmojiPickerOpen: (open: boolean, position?: { x: number; y: number }) => void;
  setContextMenu: (menu: { x: number; y: number; type: string; data: any } | null) => void;
  addToast: (toast: { message: string; type: 'info' | 'success' | 'warning' | 'error'; duration?: number }) => void;
  removeToast: (id: string) => void;
}

const defaultOverlayConfig: OverlayConfig = {
  enabled: true,
  position: 'top-right',
  size: { width: 320, height: 480 },
  click_through: false,
  show_voice: true,
  show_text: true,
  opacity: 0.95,
};

const defaultNotifications: NotificationSettings = {
  enabled: true,
  all_messages: false,
  only_mentions: true,
  none: false,
  sounds: true,
  sound_pack: 'classic',
};

const defaultKeybinds: KeybindSettings = {
  toggle_overlay: 'Control+Shift+Backtick',
  push_to_talk: 'Control+Shift+M',
  mute_mic: 'Control+Shift+M',
  deafen: 'Control+Shift+D',
  toggle_video: 'Control+Shift+V',
  toggle_screen_share: 'Control+Shift+S',
};

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      sidebarWidth: 240,
      rightSidebarOpen: false,
      rightSidebarWidth: 240,
      overlayOpen: false,
      overlayConfig: defaultOverlayConfig,
      settingsOpen: false,
      activeModal: null,
      theme: 'system',
      notifications: defaultNotifications,
      keybinds: defaultKeybinds,
      searchQuery: '',
      searchResults: [],
      commandPaletteOpen: false,
      emojiPickerOpen: false,
      emojiPickerPosition: null,
      contextMenu: null,
      toasts: [],

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
      setRightSidebarOpen: (rightSidebarOpen) => set({ rightSidebarOpen }),
      setRightSidebarWidth: (rightSidebarWidth) => set({ rightSidebarWidth }),
      setOverlayOpen: (overlayOpen) => set({ overlayOpen }),
      setOverlayConfig: (overlayConfig) =>
        set((state) => ({ overlayConfig: { ...state.overlayConfig, ...overlayConfig } })),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
      setActiveModal: (activeModal) => set({ activeModal }),
      setTheme: (theme) => set({ theme }),
      setNotifications: (notifications) =>
        set((state) => ({ notifications: { ...state.notifications, ...notifications } })),
      setKeybinds: (keybinds) =>
        set((state) => ({ keybinds: { ...state.keybinds, ...keybinds } })),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSearchResults: (searchResults) => set({ searchResults }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setEmojiPickerOpen: (emojiPickerOpen, position) =>
        set({ emojiPickerOpen, emojiPickerPosition: position || null }),
      setContextMenu: (contextMenu) => set({ contextMenu }),
      addToast: (toast) =>
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id: crypto.randomUUID() }],
        })),
      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'phantom-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebarOpen: state.sidebarOpen,
        sidebarWidth: state.sidebarWidth,
        rightSidebarOpen: state.rightSidebarOpen,
        rightSidebarWidth: state.rightSidebarWidth,
        overlayConfig: state.overlayConfig,
        theme: state.theme,
        notifications: state.notifications,
        keybinds: state.keybinds,
      }),
    }
  )
);

interface AppSettingsState {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

const defaultSettings: AppSettings = {
  overlay: defaultOverlayConfig,
  startup: true,
  hardware_acceleration: true,
  cache_limit: 1000,
  auto_clean_interval: 3600,
  theme: 'system',
  language: 'en',
  notifications: defaultNotifications,
  keybinds: defaultKeybinds,
};

export const useAppSettingsStore = create<AppSettingsState>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      updateSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),
      resetSettings: () => set({ settings: defaultSettings }),
    }),
    {
      name: 'phantom-settings',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// ============================================
// FRIEND STATE
// ============================================

interface FriendState {
  friends: FriendWithProfile[];
  pendingRequests: PendingFriendRequest[];
  sentRequests: SentFriendRequest[];
  loading: boolean;
  friendsSidebarOpen: boolean;
  setFriends: (friends: FriendWithProfile[]) => void;
  addFriend: (friend: FriendWithProfile) => void;
  removeFriend: (friendId: string) => void;
  setPendingRequests: (requests: PendingFriendRequest[]) => void;
  addPendingRequest: (request: PendingFriendRequest) => void;
  removePendingRequest: (requestId: string) => void;
  updatePendingRequest: (requestId: string, updates: Partial<PendingFriendRequest>) => void;
  setSentRequests: (requests: SentFriendRequest[]) => void;
  addSentRequest: (request: SentFriendRequest) => void;
  removeSentRequest: (requestId: string) => void;
  updateSentRequest: (requestId: string, updates: Partial<SentFriendRequest>) => void;
  setLoading: (loading: boolean) => void;
  setFriendsSidebarOpen: (open: boolean) => void;
}

export const useFriendStore = create<FriendState>()(
  persist(
    (set) => ({
      friends: [],
      pendingRequests: [],
      sentRequests: [],
      loading: false,
      friendsSidebarOpen: false,

      setFriends: (friends) => set({ friends }),
      addFriend: (friend) =>
        set((state) => ({
          friends: state.friends.some((f) => f.friend_id === friend.friend_id)
            ? state.friends
            : [friend, ...state.friends],
        })),
      removeFriend: (friendId) =>
        set((state) => ({
          friends: state.friends.filter((f) => f.friend_id !== friendId),
        })),
      setPendingRequests: (pendingRequests) => set({ pendingRequests }),
      addPendingRequest: (request) =>
        set((state) => ({
          pendingRequests: state.pendingRequests.some((r) => r.id === request.id)
            ? state.pendingRequests
            : [request, ...state.pendingRequests],
        })),
      removePendingRequest: (requestId) =>
        set((state) => ({
          pendingRequests: state.pendingRequests.filter((r) => r.id !== requestId),
        })),
      updatePendingRequest: (requestId, updates) =>
        set((state) => ({
          pendingRequests: state.pendingRequests.map((r) =>
            r.id === requestId ? { ...r, ...updates } : r
          ),
        })),
      setSentRequests: (sentRequests) => set({ sentRequests }),
      addSentRequest: (request) =>
        set((state) => ({
          sentRequests: state.sentRequests.some((r) => r.id === request.id)
            ? state.sentRequests
            : [request, ...state.sentRequests],
        })),
      removeSentRequest: (requestId) =>
        set((state) => ({
          sentRequests: state.sentRequests.filter((r) => r.id !== requestId),
        })),
      updateSentRequest: (requestId, updates) =>
        set((state) => ({
          sentRequests: state.sentRequests.map((r) =>
            r.id === requestId ? { ...r, ...updates } : r
          ),
        })),
      setLoading: (loading) => set({ loading }),
      setFriendsSidebarOpen: (open) => set({ friendsSidebarOpen: open }),
    }),
    {
      name: 'phantom-friends',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        friends: state.friends,
        pendingRequests: state.pendingRequests,
        sentRequests: state.sentRequests,
      }),
    }
  )
);