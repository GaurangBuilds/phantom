'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Command, Search, Zap, Hash, Users, MessageSquare, Settings, Keyboard, ChevronRight, Plus, Volume2, Video, Monitor, Bell, Shield, Palette, Globe } from 'lucide-react';
import { useUIStore, useServerStore, useDMStore, useAuthStore, useVoiceStore } from '@/store';
import { cn } from '@/utils/cn';

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  action: () => void;
  section?: string;
  keywords?: string[];
}

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useUIStore();
  const { servers, currentServerId, setCurrentServer, currentChannelId, setCurrentChannel } = useServerStore();
  const { dmChannels, currentDMId, setCurrentDM } = useDMStore();
  const { user } = useAuthStore();
  const { connected, toggleMute, toggleDeaf, toggleVideo, startLocalStream, stopLocalStream } = useVoiceStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo((): CommandItem[] => {
    const items: CommandItem[] = [];

    // Navigation
    if (currentServerId) {
      servers.forEach((server) => {
        items.push({
          id: `server-${server.id}`,
          label: server.name,
          description: 'Switch server',
          icon: <Hash className="w-4 h-4" />,
          action: () => { setCurrentServer(server.id); setCommandPaletteOpen(false); },
          section: 'Servers',
          keywords: [server.name, 'server', 'switch'],
        });
      });
    }

    items.push({
      id: 'create-server',
      label: 'Create Server',
      description: 'Create a new server',
      icon: <Plus className="w-4 h-4" />,
      shortcut: '⌘+N',
      action: () => { /* Open create server modal */ setCommandPaletteOpen(false); },
      section: 'Servers',
      keywords: ['create', 'new', 'server'],
    });

    items.push({
      id: 'join-server',
      label: 'Join Server',
      description: 'Join a server with an invite code',
      icon: <Users className="w-4 h-4" />,
      shortcut: '⌘+J',
      action: () => { /* Open join server modal */ setCommandPaletteOpen(false); },
      section: 'Servers',
      keywords: ['join', 'invite', 'server'],
    });

    // Direct Messages
    dmChannels.forEach((dm) => {
      const otherUser = dm.recipients?.find((u: any) => u.id !== user?.id);
      items.push({
        id: `dm-${dm.id}`,
        label: otherUser?.username || dm.name || 'Direct Message',
        description: 'Direct Message',
        icon: <MessageSquare className="w-4 h-4" />,
        action: () => { setCurrentDM(dm.id); setCommandPaletteOpen(false); },
        section: 'Direct Messages',
        keywords: [otherUser?.username || '', 'dm', 'message', 'direct'],
      });
    });

    // Voice
    if (currentChannelId) {
      items.push({
        id: 'join-voice',
        label: connected ? 'Leave Voice Channel' : 'Join Voice Channel',
        description: connected ? 'Disconnect from voice' : 'Connect to voice channel',
        icon: connected ? <Volume2 className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />,
        shortcut: '⌘+Shift+V',
        action: () => { connected ? stopLocalStream() : startLocalStream(); setCommandPaletteOpen(false); },
        section: 'Voice',
        keywords: ['voice', 'call', 'join', 'leave', 'connect', 'disconnect'],
      });

      items.push({
        id: 'toggle-mute',
        label: 'Toggle Mute',
        description: 'Mute/unmute microphone',
        icon: <Volume2 className="w-4 h-4" />,
        shortcut: '⌘+Shift+M',
        action: () => { toggleMute(); setCommandPaletteOpen(false); },
        section: 'Voice',
        keywords: ['mute', 'unmute', 'microphone', 'mic'],
      });

      items.push({
        id: 'toggle-deaf',
        label: 'Toggle Deafen',
        description: 'Deafen/undeafen',
        icon: <Volume2 className="w-4 h-4" />,
        shortcut: '⌘+Shift+D',
        action: () => { toggleDeaf(); setCommandPaletteOpen(false); },
        section: 'Voice',
        keywords: ['deafen', 'undeafen', 'audio'],
      });

      items.push({
        id: 'toggle-video',
        label: 'Toggle Video',
        description: 'Start/stop video',
        icon: <Video className="w-4 h-4" />,
        shortcut: '⌘+Shift+C',
        action: () => { toggleVideo(); setCommandPaletteOpen(false); },
        section: 'Voice',
        keywords: ['video', 'camera', 'webcam'],
      });

      items.push({
        id: 'screen-share',
        label: 'Share Screen',
        description: 'Start screen sharing',
        icon: <Monitor className="w-4 h-4" />,
        shortcut: '⌘+Shift+S',
        action: () => { /* Start screen share */ setCommandPaletteOpen(false); },
        section: 'Voice',
        keywords: ['screen', 'share', 'stream'],
      });
    }

    // Settings
    items.push({
      id: 'settings',
      label: 'User Settings',
      description: 'Open user settings',
      icon: <Settings className="w-4 h-4" />,
      shortcut: '⌘+,',
      action: () => { /* Open settings */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['settings', 'preferences', 'config'],
    });

    items.push({
      id: 'keyboard-shortcuts',
      label: 'Keyboard Shortcuts',
      description: 'View all keyboard shortcuts',
      icon: <Keyboard className="w-4 h-4" />,
      shortcut: '⌘+/',
      action: () => { /* Show shortcuts */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['shortcuts', 'keys', 'hotkeys', 'keybinds'],
    });

    items.push({
      id: 'theme',
      label: 'Toggle Theme',
      description: 'Switch between dark and light theme',
      icon: <Palette className="w-4 h-4" />,
      action: () => { /* Toggle theme */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['theme', 'dark', 'light', 'appearance'],
    });

    // Quick actions
    items.push({
      id: 'mark-read',
      label: 'Mark All as Read',
      description: 'Mark all messages as read',
      icon: <CheckCircle className="w-4 h-4" />,
      shortcut: 'Esc',
      action: () => { /* Mark read */ setCommandPaletteOpen(false); },
      section: 'Quick Actions',
      keywords: ['read', 'mark', 'clear', 'unread'],
    });

    items.push({
      id: 'notifications',
      label: 'Notification Settings',
      description: 'Configure notifications',
      icon: <Bell className="w-4 h-4" />,
      action: () => { /* Open notification settings */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['notifications', 'alerts', 'sounds'],
    });

    items.push({
      id: 'privacy',
      label: 'Privacy & Safety',
      description: 'Privacy and safety settings',
      icon: <Shield className="w-4 h-4" />,
      action: () => { /* Open privacy settings */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['privacy', 'safety', 'security'],
    });

    items.push({
      id: 'language',
      label: 'Language',
      description: 'Change application language',
      icon: <Globe className="w-4 h-4" />,
      action: () => { /* Open language settings */ setCommandPaletteOpen(false); },
      section: 'Settings',
      keywords: ['language', 'locale', 'translate'],
    });

    return items;
  }, [servers, currentServerId, dmChannels, user, currentChannelId, connected, setCurrentServer, setCurrentChannel, setCurrentDM, setCommandPaletteOpen, toggleMute, toggleDeaf, toggleVideo, startLocalStream, stopLocalStream]);

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return commands;

    const searchTerms = query.toLowerCase().split(' ').filter(Boolean);
    return commands
      .map((cmd) => {
        const searchable = [
          cmd.label.toLowerCase(),
          cmd.description?.toLowerCase() || '',
          cmd.section?.toLowerCase() || '',
          ...(cmd.keywords || []),
        ].join(' ');

        const score = searchTerms.reduce((acc, term) => {
          if (searchable.includes(term)) acc += 1;
          if (cmd.label.toLowerCase().startsWith(term)) acc += 10;
          return acc;
        }, 0);

        return { cmd, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ cmd }) => cmd);
  }, [commands, query]);

  const groupedCommands = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {};
    filteredCommands.forEach((cmd) => {
      const section = cmd.section || 'Other';
      if (!groups[section]) groups[section] = [];
      groups[section].push(cmd);
    });
    return groups;
  }, [filteredCommands]);

  useEffect(() => {
    setSelectedIndex(0);
    inputRef.current?.focus();
  }, [commandPaletteOpen, query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!commandPaletteOpen) return;

      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setQuery('');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredCommands.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        filteredCommands[selectedIndex]?.action();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, filteredCommands, selectedIndex, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -20 }}
      className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center pt-20 px-4"
      onClick={() => { setCommandPaletteOpen(false); setQuery(''); }}
    >
      <motion.div
        className="w-full max-w-2xl bg-[var(--bg-base)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-4 py-3 border-b border-[var(--border-subtle)]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a command or search..."
              className="w-full pl-10 pr-10 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
              autoFocus
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 text-xs bg-[var(--bg-hover)] text-[var(--text-muted)] rounded">
              ⌘+K
            </kbd>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {Object.entries(groupedCommands).map(([section, items]) => (
            <div key={section} className="py-2">
              <div className="px-4 py-1.5 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                {section}
              </div>
              {items.map((item, index) => {
                const isSelected = filteredCommands.indexOf(item) === selectedIndex;
                return (
                  <motion.button
                    key={item.id}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left',
                      'transition-colors duration-100',
                      isSelected
                        ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    )}
                    onClick={() => { item.action(); setQuery(''); }}
                    onMouseEnter={() => setSelectedIndex(filteredCommands.indexOf(item))}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <span className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                      {item.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.label}</p>
                      {item.description && (
                        <p className="text-xs text-[var(--text-muted)] truncate">{item.description}</p>
                      )}
                    </div>
                    {item.shortcut && (
                      <kbd className="px-2 py-0.5 text-xs bg-[var(--bg-elevated)] text-[var(--text-muted)] rounded font-mono">
                        {item.shortcut}
                      </kbd>
                    )}
                  </motion.button>
                );
              })}
            </div>
          ))}

          {filteredCommands.length === 0 && query && (
            <div className="px-4 py-8 text-center text-[var(--text-muted)]">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No commands found for "{query}"</p>
            </div>
          )}

          {filteredCommands.length === 0 && !query && (
            <div className="px-4 py-8 text-center text-[var(--text-muted)]">
              <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Type to search commands...</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

import { CheckCircle } from 'lucide-react';