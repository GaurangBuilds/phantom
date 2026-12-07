'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogOut, Settings, User, Bell, Shield, Key, Palette, Globe, Moon, Sun, Monitor, HelpCircle, Info, ChevronRight, Mic, Headphones, MessageSquare, Users } from 'lucide-react';
import { useAuthStore, useUIStore, useVoiceStore, useFriendStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';
import { StatusPicker } from '@/components/app-shell/StatusPicker';

export function UserPanel() {
  const { user, setUser, logout } = useAuthStore();
  const { theme, setTheme, notifications, keybinds } = useUIStore();
  const { selfMute, selfDeaf, toggleMute, toggleDeaf } = useVoiceStore();
  const { pendingRequests } = useFriendStore();
  const [showSettings, setShowSettings] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [friendsSidebarOpen, setFriendsSidebarOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setShowSettings(false);
        setShowStatusPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const statusColors = {
    online: 'var(--status-online)',
    idle: 'var(--status-idle)',
    dnd: 'var(--status-dnd)',
    invisible: 'var(--status-offline)',
    offline: 'var(--status-offline)',
  };

  const statusLabels = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    invisible: 'Invisible',
    offline: 'Offline',
  };

  if (!user) return null;

  return (
    <div className="relative" ref={panelRef}>
      <div className="flex items-center gap-3 h-12 px-3 border-t border-[var(--border-subtle)] bg-[var(--bg-base)]">
        <Tooltip content={statusLabels[user.status] || 'Online'} position="top">
          <button
            className="relative w-8 h-8 rounded-full flex-shrink-0 overflow-hidden"
            onClick={() => setShowStatusPicker(!showStatusPicker)}
            aria-label="User menu"
            aria-expanded={showStatusPicker}
          >
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium">
                {user.username.charAt(0).toUpperCase()}
              </div>
            )}
            <span className={cn(
              'absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-base)]',
              `bg-[${statusColors[user.status]}]`
            )} />
          </button>
        </Tooltip>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
            {user.display_name || user.username}
          </p>
          <p className="text-xs text-[var(--text-muted)] truncate">@{user.username}</p>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip content={selfMute ? 'Unmute' : 'Mute'} position="left">
            <button
              className={cn(
                'p-1.5 rounded-lg transition-colors',
                selfMute ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
              onClick={toggleMute}
              aria-label={selfMute ? 'Unmute' : 'Mute'}
            >
              <Mic className={cn('w-4 h-4', selfMute && 'text-[var(--danger)]')} />
            </button>
          </Tooltip>
          <Tooltip content={selfDeaf ? 'Undeafen' : 'Deafen'} position="left">
            <button
              className={cn(
                'p-1.5 rounded-lg transition-colors',
                selfDeaf ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
              onClick={toggleDeaf}
              aria-label={selfDeaf ? 'Undeafen' : 'Deafen'}
            >
              <Headphones className={cn('w-4 h-4', selfDeaf && 'text-[var(--danger)]')} />
            </button>
          </Tooltip>
          <Tooltip content={friendsSidebarOpen ? 'Close Friends' : 'Open Friends'} position="left">
            <button
              className={cn(
                'p-1.5 rounded-lg transition-colors relative',
                friendsSidebarOpen
                  ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
              onClick={() => setFriendsSidebarOpen(!friendsSidebarOpen)}
              aria-label={friendsSidebarOpen ? 'Close Friends' : 'Open Friends'}
            >
              <Users className={cn('w-4 h-4')} />
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--danger)] text-[var(--text-inverse)] text-[10px] font-medium rounded-full flex items-center justify-center">
                  {pendingRequests.length > 9 ? '9+' : pendingRequests.length}
                </span>
              )}
            </button>
          </Tooltip>
          <Tooltip content="Settings" position="left">
            <button
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
              onClick={() => setShowSettings(!showSettings)}
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </div>

      <AnimatePresence>
        {showStatusPicker && (
          <StatusPicker
            currentStatus={user.status}
            onSelect={(status) => {
              if (setUser) {
                setUser({ ...user, status });
              }
              setShowStatusPicker(false);
            }}
            onClose={() => setShowStatusPicker(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSettings && (
          <UserSettingsPanel onClose={() => setShowSettings(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function UserSettingsPanel({ onClose }: { onClose: () => void }) {
  const { theme, setTheme, notifications, setNotifications, keybinds, setKeybinds } = useUIStore();
  const { user, logout } = useAuthStore();
  const [activeSection, setActiveSection] = useState<'account' | 'appearance' | 'notifications' | 'keybinds' | 'privacy'>('account');

  const sections = [
    { id: 'account', label: 'My Account', icon: User },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'keybinds', label: 'Keybinds', icon: Key },
    { id: 'privacy', label: 'Privacy & Safety', icon: Shield },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: -20, y: 10 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: -20, y: -10 }}
      className="absolute bottom-full right-0 mb-2 w-72 bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl shadow-2xl overflow-hidden z-50"
      role="dialog"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
        <h2 className="font-semibold text-[var(--text-primary)]">Settings</h2>
        <button
          className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex">
        <nav className="w-24 border-r border-[var(--border-subtle)] py-2">
          {sections.map((section) => (
            <button
              key={section.id}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors',
                activeSection === section.id
                  ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              )}
              onClick={() => setActiveSection(section.id as any)}
            >
              <section.icon className="w-4 h-4" />
              <span className="truncate">{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex-1 p-4 overflow-y-auto max-h-[400px]">
          {activeSection === 'account' && (
            <AccountSection user={user} onLogout={logout} />
          )}
          {activeSection === 'appearance' && (
            <AppearanceSection theme={theme} onThemeChange={setTheme} />
          )}
          {activeSection === 'notifications' && (
            <NotificationsSection notifications={notifications} onChange={setNotifications} />
          )}
          {activeSection === 'keybinds' && (
            <KeybindsSection keybinds={keybinds} onChange={setKeybinds} />
          )}
          {activeSection === 'privacy' && (
            <PrivacySection />
          )}
        </div>
      </div>
    </motion.div>
  );
}

function AccountSection({ user, onLogout }: { user: any; onLogout: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-3 bg-[var(--bg-elevated)] rounded-lg">
        {user.avatar_url ? (
          <img src={user.avatar_url} alt={user.username} className="w-12 h-12 rounded-full" />
        ) : (
          <div className="w-12 h-12 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium text-xl">
            {user.username.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          <p className="font-medium text-[var(--text-primary)]">{user.display_name || user.username}</p>
          <p className="text-sm text-[var(--text-muted)]">@{user.username}</p>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors">
          <User className="w-4 h-4" />
          Edit Profile
        </button>
        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors">
          <Key className="w-4 h-4" />
          Change Password
        </button>
        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors">
          <Shield className="w-4 h-4" />
          Two-Factor Authentication
        </button>
        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--danger)]/10 rounded-lg transition-colors" onClick={onLogout}>
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </div>
  );
}

function AppearanceSection({ theme, onThemeChange }: { theme: 'dark' | 'light' | 'system'; onThemeChange: (theme: 'dark' | 'light' | 'system') => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Theme</h3>
        <div className="grid grid-cols-3 gap-2">
          {(['dark', 'light', 'system'] as const).map((t) => (
            <button
              key={t}
              className={cn(
                'p-3 rounded-lg border-2 transition-colors text-center',
                theme === t
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-dim)]'
                  : 'border-[var(--border-default)] hover:border-[var(--border-focus)]'
              )}
              onClick={() => onThemeChange(t)}
            >
              <div className={cn('w-8 h-8 rounded-lg mx-auto mb-2',
                t === 'dark' && 'bg-[var(--bg-deep)]',
                t === 'light' && 'bg-white',
                t === 'system' && 'bg-gradient-to-r from-[var(--bg-deep)] to-white'
              )} />
              <p className="text-xs font-medium capitalize">{t}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Font Scale</h3>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[var(--text-muted)]">Small</span>
          <input type="range" min={0.75} max={1.5} step={0.05} value={1} className="flex-1 accent-[var(--accent-primary)]" />
          <span className="text-sm text-[var(--text-muted)]">Large</span>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-[var(--text-primary)]">Compact Mode</span>
          <button className="relative w-11 h-6 rounded-full bg-[var(--bg-hover)]" />
        </label>
      </div>
    </div>
  );
}

function NotificationsSection({ notifications, onChange }: { notifications: any; onChange: (n: any) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Notification Settings</h3>
        <div className="space-y-2">
          {['all_messages', 'only_mentions', 'none'].map((mode) => (
            <label key={mode} className="flex items-center gap-3 cursor-pointer">
              <input
                type="radio"
                name="notify-mode"
                checked={notifications[mode]}
                onChange={() => onChange({ [mode]: true })}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span className="text-sm text-[var(--text-primary)] capitalize">{mode.replace('_', ' ')}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-[var(--text-primary)]">Notification Sounds</span>
          <button className="relative w-11 h-6 rounded-full bg-[var(--accent-primary)]" />
        </label>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Sound Pack</h3>
        <select className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none">
          <option value="classic">Classic</option>
          <option value="minimal">Minimal</option>
          <option value="custom">Custom</option>
        </select>
      </div>
    </div>
  );
}

function KeybindsSection({ keybinds, onChange }: { keybinds: any; onChange: (k: any) => void }) {
  const keybindList = [
    { key: 'toggle_overlay', label: 'Toggle Overlay', default: 'Ctrl+Shift+`' },
    { key: 'push_to_talk', label: 'Push to Talk', default: 'Ctrl+Shift+M' },
    { key: 'mute_mic', label: 'Mute Microphone', default: 'Ctrl+Shift+M' },
    { key: 'deafen', label: 'Deafen', default: 'Ctrl+Shift+D' },
    { key: 'toggle_video', label: 'Toggle Video', default: 'Ctrl+Shift+V' },
    { key: 'toggle_screen_share', label: 'Toggle Screen Share', default: 'Ctrl+Shift+S' },
  ];

  return (
    <div className="space-y-3">
      {keybindList.map((kb) => (
        <div key={kb.key} className="flex items-center justify-between">
          <span className="text-sm text-[var(--text-primary)]">{kb.label}</span>
          <button
            className="px-3 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-sm font-mono text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none min-w-[140px]"
          >
            {keybinds[kb.key] || kb.default}
          </button>
        </div>
      ))}
    </div>
  );
}

function PrivacySection() {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Privacy Settings</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--text-primary)]">Allow Direct Messages from Server Members</span>
            <button className="relative w-11 h-6 rounded-full bg-[var(--accent-primary)]" />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--text-primary)]">Allow Friend Requests from Everyone</span>
            <button className="relative w-11 h-6 rounded-full bg-[var(--bg-hover)]" />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--text-primary)]">Show Current Game/Activity</span>
            <button className="relative w-11 h-6 rounded-full bg-[var(--accent-primary)]" />
          </label>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Data & Analytics</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--text-primary)]">Usage Statistics</span>
            <button className="relative w-11 h-6 rounded-full bg-[var(--bg-hover)]" />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--text-primary)]">Crash Reports</span>
            <button className="relative w-11 h-6 rounded-full bg-[var(--accent-primary)]" />
          </label>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <button className="w-full px-4 py-2.5 bg-[var(--danger)]/20 text-[var(--danger)] rounded-lg hover:bg-[var(--danger)]/30 transition-colors font-medium">
          Request Data Deletion
        </button>
      </div>
    </div>
  );
}