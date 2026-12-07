import '@testing-library/jest-dom';
import { vi } from 'vitest';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

Object.defineProperty(window, 'crypto', {
  writable: true,
  value: {
    randomUUID: () => Math.random().toString(36).substring(2, 15),
  },
});

Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  value: vi.fn(() => 'blob:mock-url'),
});

Object.defineProperty(URL, 'revokeObjectURL', {
  writable: true,
  value: vi.fn(),
});

HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  drawImage: vi.fn(),
  convertToBlob: vi.fn().mockResolvedValue(new Blob()),
}));

window.OffscreenCanvas = vi.fn().mockImplementation(() => ({
  getContext: vi.fn(() => ({
    drawImage: vi.fn(),
    convertToBlob: vi.fn().mockResolvedValue(new Blob()),
  })),
  width: 0,
  height: 0,
})) as any;

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signUp: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    channel: vi.fn().mockReturnValue({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockResolvedValue({ error: null }),
      unsubscribe: vi.fn(),
      track: vi.fn(),
      untrack: vi.fn(),
      presenceState: vi.fn().mockReturnValue({}),
      send: vi.fn(),
    }),
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({ data: { path: 'test' }, error: null }),
        getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: 'http://test.com' } }),
        remove: vi.fn().mockResolvedValue({ error: null }),
        createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'http://test.com' }, error: null }),
      }),
    },
    functions: {
      invoke: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    }),
  }),
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    channel: vi.fn().mockReturnValue({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockResolvedValue({ error: null }),
      unsubscribe: vi.fn(),
      track: vi.fn(),
      untrack: vi.fn(),
      presenceState: vi.fn().mockReturnValue({}),
      send: vi.fn(),
    }),
  },
  subscribeToMessages: vi.fn(),
  subscribeToVoiceStates: vi.fn(),
  subscribeToPresence: vi.fn(),
  trackPresence: vi.fn(),
  untrackPresence: vi.fn(),
  uploadFile: vi.fn().mockResolvedValue({ data: { path: 'test' }, error: null }),
  getPublicUrl: vi.fn().mockResolvedValue('http://test.com'),
  deleteFile: vi.fn().mockResolvedValue({ error: null }),
  callEdgeFunction: vi.fn().mockResolvedValue({ data: {}, error: null }),
}));

vi.mock('@/hooks/useSupabase', () => ({
  useSupabaseAuth: vi.fn(() => ({ user: null, session: null })),
  useSupabaseRealtime: vi.fn(() => ({
    subscribeToServerChannels: vi.fn(),
    subscribeToChannelMessages: vi.fn(),
    subscribeToChannelVoice: vi.fn(),
    subscribeToPresence: vi.fn(),
    unsubscribeFromChannel: vi.fn(),
    unsubscribeFromServer: vi.fn(),
    cleanup: vi.fn(),
  })),
  useMessageSubscription: vi.fn(),
  useVoiceSubscription: vi.fn(),
  useTypingIndicator: vi.fn(() => ({ startTyping: vi.fn(), stopTyping: vi.fn() })),
  useMediaDevices: vi.fn(() => ({
    devices: [],
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
    permissionState: 'prompt',
    requestPermissions: vi.fn(),
  })),
  useWebRTC: vi.fn(() => ({
    localStream: null,
    remoteStreams: new Map(),
    peerConnections: new Map(),
    createPeerConnection: vi.fn(),
    startLocalStream: vi.fn().mockResolvedValue(new MediaStream()),
    stopLocalStream: vi.fn(),
    toggleMute: vi.fn(),
    toggleDeaf: vi.fn(),
    toggleVideo: vi.fn(),
    switchInputDevice: vi.fn(),
    switchVideoDevice: vi.fn(),
    selfMute: false,
    selfDeaf: false,
    selfVideo: false,
  })),
  useCacheCleaner: vi.fn(() => ({ manualClean: vi.fn(), pruneChannelCache: vi.fn() })),
}));

vi.mock('@/store', () => ({
  useAuthStore: vi.fn(() => ({
    user: null,
    session: null,
    isLoading: false,
    setUser: vi.fn(),
    setSession: vi.fn(),
    setLoading: vi.fn(),
    logout: vi.fn(),
  })),
  useServerStore: vi.fn(() => ({
    servers: [],
    currentServerId: null,
    currentChannelId: null,
    channels: new Map(),
    serverMembers: new Map(),
    roles: new Map(),
    customEmojis: new Map(),
    setServers: vi.fn(),
    addServer: vi.fn(),
    updateServer: vi.fn(),
    removeServer: vi.fn(),
    setCurrentServer: vi.fn(),
    setCurrentChannel: vi.fn(),
    setChannels: vi.fn(),
    addChannel: vi.fn(),
    updateChannel: vi.fn(),
    removeChannel: vi.fn(),
    reorderChannels: vi.fn(),
    setServerMembers: vi.fn(),
    addServerMember: vi.fn(),
    updateServerMember: vi.fn(),
    removeServerMember: vi.fn(),
    setRoles: vi.fn(),
    setCustomEmojis: vi.fn(),
  })),
  useMessageStore: vi.fn(() => ({
    messages: new Map(),
    messageCache: new Map(),
    optimisticMessages: new Map(),
    typingUsers: new Map(),
    unreadCounts: new Map(),
    mentionCounts: new Map(),
    setMessages: vi.fn(),
    prependMessages: vi.fn(),
    appendMessages: vi.fn(),
    addMessage: vi.fn(),
    updateMessage: vi.fn(),
    deleteMessage: vi.fn(),
    addOptimisticMessage: vi.fn(),
    confirmOptimisticMessage: vi.fn(),
    removeOptimisticMessage: vi.fn(),
    setTypingUsers: vi.fn(),
    addTypingUser: vi.fn(),
    removeTypingUser: vi.fn(),
    setUnreadCount: vi.fn(),
    incrementUnreadCount: vi.fn(),
    clearUnreadCount: vi.fn(),
    setMentionCount: vi.fn(),
    clearCache: vi.fn(),
    pruneCache: vi.fn(),
  })),
  useDMStore: vi.fn(() => ({
    dmChannels: [],
    currentDMId: null,
    setDMChannels: vi.fn(),
    addDMChannel: vi.fn(),
    updateDMChannel: vi.fn(),
    removeDMChannel: vi.fn(),
    setCurrentDM: vi.fn(),
  })),
  useVoiceStore: vi.fn(() => ({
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
    setConnected: vi.fn(),
    setCurrentChannel: vi.fn(),
    setSessionId: vi.fn(),
    setLocalStream: vi.fn(),
    addRemoteStream: vi.fn(),
    removeRemoteStream: vi.fn(),
    addPeerConnection: vi.fn(),
    removePeerConnection: vi.fn(),
    setSelfMute: vi.fn(),
    setSelfDeaf: vi.fn(),
    setSelfVideo: vi.fn(),
    setSelfStream: vi.fn(),
    setInputVolume: vi.fn(),
    setOutputVolume: vi.fn(),
    setSelectedInputDevice: vi.fn(),
    setSelectedOutputDevice: vi.fn(),
    setSelectedVideoDevice: vi.fn(),
    updateVoiceState: vi.fn(),
    removeVoiceState: vi.fn(),
    clearVoiceState: vi.fn(),
  })),
  useUIStore: vi.fn(() => ({
    sidebarOpen: true,
    sidebarWidth: 240,
    rightSidebarOpen: false,
    rightSidebarWidth: 240,
    overlayOpen: false,
    overlayConfig: {
      enabled: true,
      position: 'top-right',
      size: { width: 320, height: 480 },
      click_through: false,
      show_voice: true,
      show_text: true,
      opacity: 0.95,
    },
    settingsOpen: false,
    activeModal: null,
    theme: 'system',
    notifications: {
      enabled: true,
      all_messages: false,
      only_mentions: true,
      none: false,
      sounds: true,
      sound_pack: 'classic',
    },
    keybinds: {
      toggle_overlay: 'Control+Shift+Backtick',
      push_to_talk: 'Control+Shift+M',
      mute_mic: 'Control+Shift+M',
      deafen: 'Control+Shift+D',
      toggle_video: 'Control+Shift+V',
      toggle_screen_share: 'Control+Shift+S',
    },
    searchQuery: '',
    searchResults: [],
    commandPaletteOpen: false,
    emojiPickerOpen: false,
    emojiPickerPosition: null,
    contextMenu: null,
    toasts: [],
    setSidebarOpen: vi.fn(),
    setSidebarWidth: vi.fn(),
    setRightSidebarOpen: vi.fn(),
    setRightSidebarWidth: vi.fn(),
    setOverlayOpen: vi.fn(),
    setOverlayConfig: vi.fn(),
    setSettingsOpen: vi.fn(),
    setActiveModal: vi.fn(),
    setTheme: vi.fn(),
    setNotifications: vi.fn(),
    setKeybinds: vi.fn(),
    setSearchQuery: vi.fn(),
    setSearchResults: vi.fn(),
    setCommandPaletteOpen: vi.fn(),
    setEmojiPickerOpen: vi.fn(),
    setContextMenu: vi.fn(),
    addToast: vi.fn(),
    removeToast: vi.fn(),
  })),
  useAppSettingsStore: vi.fn(() => ({
    settings: {
      overlay: {
        enabled: true,
        position: 'top-right',
        size: { width: 320, height: 480 },
        click_through: false,
        show_voice: true,
        show_text: true,
        opacity: 0.95,
      },
      startup: true,
      hardware_acceleration: true,
      cache_limit: 1000,
      auto_clean_interval: 3600,
      theme: 'system',
      language: 'en',
      notifications: {
        enabled: true,
        all_messages: false,
        only_mentions: true,
        none: false,
        sounds: true,
        sound_pack: 'classic',
      },
      keybinds: {
        toggle_overlay: 'Control+Shift+Backtick',
        push_to_talk: 'Control+Shift+M',
        mute_mic: 'Control+Shift+M',
        deafen: 'Control+Shift+D',
        toggle_video: 'Control+Shift+V',
        toggle_screen_share: 'Control+Shift+S',
      },
    },
    updateSettings: vi.fn(),
    resetSettings: vi.fn(),
  })),
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    aside: ({ children, ...props }: any) => <aside {...props}>{children}</aside>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
  AnimateSharedLayout: ({ children }: any) => <>{children}</>,
}));

vi.mock('lucide-react', () => {
  const icons = [
    'Plus', 'Compass', 'Settings', 'ChevronDown', 'FolderPlus', 'Hash', 'Lock', 'MessageSquare',
    'Volume2', 'Globe', 'Bell', 'Pencil', 'Trash2', 'Copy', 'Eye', 'Speaker', 'ChevronRight',
    'Mic', 'MicOff', 'Headphones', 'HeadphonesOff', 'Video', 'VideoOff', 'Monitor', 'Share2',
    'X', 'ChevronLeft', 'UserPlus', 'Search', 'Zap', 'Users', 'Reply', 'Flag', 'Pin', 'Edit2',
    'Link', 'MoreVertical', 'Send', 'Paperclip', 'Smile', 'Gift', 'CheckCircle', 'AlertCircle',
    'Info', 'AlertTriangle', 'Keyboard', 'Palette', 'Shield', 'Key', 'Moon', 'Sun', 'HelpCircle',
    'Image', 'Loader2', 'Download', 'Upload', 'ChevronUp', 'Maximize2', 'LogOut', 'User', 'Wifi',
    'Circle', 'CircleDot', 'Heart', 'ThumbsUp', 'Laugh', 'Cry', 'Angry', 'Rocket', 'Star', 'PartyPopper',
    'PawPrint', 'Coffee', 'Soccer', 'Lightbulb', 'Flag', 'FileText',
  ];
  const mockComponents = icons.reduce((acc, name) => {
    acc[name] = ({ className, ...props }: any) => (
      <svg className={className} {...props} data-testid={`icon-${name.toLowerCase()}`} />
    );
    return acc;
  }, {} as Record<string, any>);
  return mockComponents;
});

vi.mock('clsx', () => ({
  clsx: (...args: any[]) => args.filter(Boolean).join(' '),
}));

vi.mock('tailwind-merge', () => ({
  twMerge: (...args: any[]) => args.filter(Boolean).join(' '),
}));

vi.mock('date-fns', () => ({
  formatDistanceToNow: vi.fn((date) => 'just now'),
}));

vi.mock('marked', () => ({
  marked: {
    parse: vi.fn((text) => `<p>${text}</p>`),
  },
}));

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((html) => html),
  },
}));

vi.mock('twemoji', () => ({
  parse: vi.fn((text) => text),
}));