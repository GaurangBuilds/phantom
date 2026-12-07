'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, Mic, VideoOff, User, Settings, VolumeX, ChevronRight, Users } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';

interface VoiceUser {
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  channel_id: string;
  speaking: boolean;
  volume: number;
  self_mute: boolean;
  self_deaf: boolean;
  self_video: boolean;
  self_stream: boolean;
  suppress: boolean;
  joined_at: string;
}

interface VoiceUserListProps {
  isOpen: boolean;
  onClose: () => void;
  voiceStates: Map<string, any>;
  currentChannelId: string | null;
  localUserId: string | null;
}

export function VoiceUserList({
  isOpen,
  onClose,
  voiceStates,
  currentChannelId,
  localUserId,
}: VoiceUserListProps) {
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'activity' | 'name' | 'volume'>('activity');

  const users = Array.from(voiceStates.values())
    .filter(v => v.channel_id === currentChannelId)
    .map(v => ({
      user_id: v.user_id,
      username: v.username,
      avatar_url: v.avatar_url,
      speaking: v.speaking,
      volume: v.volume || 0,
      self_mute: v.self_mute,
      self_deaf: v.self_deaf,
      self_video: v.self_video,
      self_stream: v.self_stream,
      joined_at: v.joined_at,
    }));

  const sortedUsers = [...users].sort((a, b) => {
    if (sortBy === 'activity') {
      return (b.speaking ? 1 : 0) - (a.speaking ? 1 : 0) || b.volume - a.volume;
    } else if (sortBy === 'name') {
      return a.username.localeCompare(b.username);
    } else {
      return b.volume - a.volume;
    }
  });

  const speakingUsers = sortedUsers.filter(u => u.speaking);
  const silentUsers = sortedUsers.filter(u => !u.speaking);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 300 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 300 }}
          className="fixed top-0 right-0 bottom-16 z-50 w-72 bg-[var(--bg-base)] border-l border-[var(--border-subtle)] flex flex-col shadow-2xl"
        >
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between h-12 px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]"
          >
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--accent-primary)]" />
              <h2 className="font-semibold text-[var(--text-primary)]">Participants</h2>
              <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-0.5 rounded-full">
                {users.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Tooltip content="Sort by" position="bottom">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2 py-1 text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
                >
                  <option value="activity">Activity</option>
                  <option value="name">Name</option>
                  <option value="volume">Volume</option>
                </select>
              </Tooltip>

              <motion.button
                className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                onClick={onClose}
                aria-label="Close"
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {sortedUsers.length > 0 && (
              <div>
                {speakingUsers.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <span>Speaking ({speakingUsers.length})</span>
                    </div>
                    <AnimatePresence mode="popLayout">
                      {speakingUsers.map((user) => (
                        <VoiceUserItem
                          key={user.user_id}
                          user={user}
                          isLocal={user.user_id === localUserId}
                          isExpanded={expandedUsers.has(user.user_id)}
                          onToggleExpand={() => {
                            setExpandedUsers(prev => {
                              const next = new Set(prev);
                              if (next.has(user.user_id)) next.delete(user.user_id);
                              else next.add(user.user_id);
                              return next;
                            });
                          }}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}

                {silentUsers.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <span>Others ({silentUsers.length})</span>
                    </div>
                    <AnimatePresence mode="popLayout">
                      {silentUsers.map((user) => (
                        <VoiceUserItem
                          key={user.user_id}
                          user={user}
                          isLocal={user.user_id === localUserId}
                          isExpanded={expandedUsers.has(user.user_id)}
                          onToggleExpand={() => {
                            setExpandedUsers(prev => {
                              const next = new Set(prev);
                              if (next.has(user.user_id)) next.delete(user.user_id);
                              else next.add(user.user_id);
                              return next;
                            });
                          }}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}
            {users.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center h-full text-center text-[var(--text-muted)]"
              >
                <Users className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-sm">No one here yet</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">Invite friends to start a voice chat</p>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface VoiceUserItemProps {
  user: {
    user_id: string;
    username: string;
    display_name?: string;
    avatar_url?: string;
    speaking: boolean;
    volume: number;
    self_mute: boolean;
    self_deaf: boolean;
    self_video: boolean;
    self_stream: boolean;
  };
  isLocal: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

function VoiceUserItem({
  user,
  isLocal,
  isExpanded,
  onToggleExpand,
}: VoiceUserItemProps) {
  const [volume, setVolume] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const statusColors = {
    speaking: 'var(--accent-primary)',
    muted: 'var(--danger)',
    deaf: 'var(--warning)',
    streaming: 'var(--accent-secondary)',
    video: 'var(--info)',
    default: 'var(--text-muted)',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={cn(
        'rounded-xl overflow-hidden transition-all duration-300',
        'bg-[var(--bg-elevated)] border border-[var(--border-default)]',
        isLocal && 'border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/5'
      )}
    >
      <motion.button
        className="w-full px-3 py-2 flex items-center gap-3"
        onClick={onToggleExpand}
        style={{ cursor: 'pointer' }}
        whileHover={{ backgroundColor: 'var(--bg-hover)' }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="relative w-10 h-10 rounded-full flex-shrink-0 overflow-hidden">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium">
              {user.username.charAt(0).toUpperCase()}
            </div>
          )}
          <div className={cn(
            'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[var(--bg-elevated)]',
            user.speaking && 'bg-[var(--accent-primary)] animate-pulse',
            user.self_mute && '!bg-[var(--danger)]',
            user.self_deaf && '!bg-[var(--warning)]',
            !user.speaking && !user.self_mute && !user.self_deaf && 'bg-[var(--text-muted)]'
          )} />
          {user.self_video && (
            <span className="absolute top-0 right-0 w-4 h-4 bg-[var(--info)] text-[var(--bg-deep)] rounded-full flex items-center justify-center text-[10px]">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L3 14.347V6a1 1 0 011-1h16a1 1 0 011 1v10.674a1 1 0 01-.447.894l-8 4a1 1 0 01-.78 0L3 16.367V8a1 1 0 011-1h2.294a1 1 0 01.894-.447l8-4a1 1 0 01.78 0z" /></svg>
            </span>
          )}
          {user.self_stream && (
            <span className="absolute top-0 left-0 w-4 h-4 bg-[var(--accent-secondary)] text-[var(--bg-deep)] rounded-full flex items-center justify-center text-[10px]">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2" /></svg>
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[var(--text-primary)] truncate">
              {user.username}
            </span>
            {isLocal && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] rounded-full">
                You
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            {user.volume > 0 && (
              <span className="flex items-center gap-1">
                <Volume2 className="w-3 h-3" />
                <span>{Math.round(user.volume * 100)}%</span>
              </span>
            )}
            <span className="flex items-center gap-1 text-[var(--text-muted)]">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: user.speaking ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
              <span>{user.speaking ? 'Speaking' : 'Silent'}</span>
            </span>
            {user.self_deaf && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[var(--warning)]/20 text-[var(--warning)] rounded-full">
                Deafened
              </span>
            )}
            {user.self_stream && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)] rounded-full">
                Streaming
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ChevronRight
            className={cn('w-4 h-4 text-[var(--text-muted)] transition-transform', 'rotate-90')}
          />
        </div>
      </motion.button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-[var(--border-subtle)] p-3 space-y-3"
          >
            {/* Volume Control */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Volume</span>
                <span className="text-xs font-mono text-[var(--text-muted)]">{Math.round(100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={100}
                className="w-full accent-[var(--accent-primary)]"
                onChange={(e) => {}}
              />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <Volume2 className="w-5 h-5" />
                <span className="text-xs">Volume</span>
              </button>
              <button className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <Mic className="w-5 h-5" />
                <span className="text-xs">Mute</span>
              </button>
              <button className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <User className="w-5 h-5" />
                <span className="text-xs">Profile</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}