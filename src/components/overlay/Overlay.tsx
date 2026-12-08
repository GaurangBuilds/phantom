/* eslint-disable @typescript-eslint/no-unused-expressions */
'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Headphones,
  Video,
  VideoOff,
  Monitor,
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Settings,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import {
  useVoiceStore,
  useUIStore,
  useMessageStore,
  useAuthStore,
  useServerStore,
  useDMStore,
} from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';

function MinimizedOverlay({
  connected,
  overlayConfig,
  handleDragStart,
  setMinimized,
}: {
  connected: boolean;
  overlayConfig: any;
  handleDragStart: (e: React.MouseEvent) => void;
  setMinimized: (v: boolean) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass fixed z-50 rounded-2xl p-2 shadow-lg"
      style={{
        left: overlayConfig.position.includes('left') ? 20 : 'auto',
        right: overlayConfig.position.includes('right') ? 20 : 'auto',
        top: overlayConfig.position.includes('top') ? 20 : 'auto',
        bottom: overlayConfig.position.includes('bottom') ? 20 : 'auto',
        opacity: overlayConfig.opacity,
      }}
      onMouseDown={handleDragStart}
    >
      <button
        className={cn(
          'flex items-center justify-center rounded-xl p-2 transition-all duration-200',
          connected
            ? 'bg-[var(--status-online)]/20 text-[var(--status-online)]'
            : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
        )}
        onClick={() => setMinimized(false)}
        aria-label="Expand overlay"
      >
        <Mic className="h-5 w-5" />
      </button>
    </motion.div>
  );
}

export function Overlay() {
  const { overlayConfig, overlayOpen, setOverlayOpen, setOverlayConfig } = useUIStore();
  const {
    connected,
    currentChannelId,
    voiceStates,
    selfMute,
    selfDeaf,
    selfVideo,
    selfStream,
    inputVolume,
    toggleMute,
    toggleDeaf,
    toggleVideo,
  } = useVoiceStore();
  const { user } = useAuthStore();
  const { currentServerId } = useServerStore();
  const { currentDMId, dmChannels } = useDMStore();
  const { unreadCounts, mentionCounts } = useMessageStore();
  const [showVoice, setShowVoice] = useState(true);
  const [showText, setShowText] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });

  const channel = currentServerId
    ? (useServerStore.getState().channels[currentServerId] || []).find(
        c => c.id === currentChannelId
      )
    : null;

  const dm = currentDMId ? dmChannels.find(c => c.id === currentDMId) : null;

  const speakingUsers = Array.from(voiceStates.values()).filter(v => v.speaking && !v.self_mute);

  const handleDragStart = (e: React.MouseEvent) => {
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleDrag = (e: MouseEvent) => {
    if (dragPos.x || dragPos.y) {
      // In Tauri, we'd use window drag API
    }
  };

  const handleDragEnd = () => {
    setDragPos({ x: 0, y: 0 });
  };

  const dragPosDeps = [dragPos];
  const setupDragListeners = () => {
    window.addEventListener('mousemove', handleDrag);
    window.addEventListener('mouseup', handleDragEnd);
  };
  const cleanupDragListeners = () => {
    window.removeEventListener('mousemove', handleDrag);
    window.removeEventListener('mouseup', handleDragEnd);
  };
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  const _cleanupDragListeners = cleanupDragListeners;
  useEffect(() => {
    setupDragListeners();
    return cleanupDragListeners;
  }, dragPosDeps);

  if (!overlayOpen || !overlayConfig.enabled) return null;

  if (minimized) {
    return (
      <MinimizedOverlay
        connected={connected}
        overlayConfig={overlayConfig}
        handleDragStart={handleDragStart}
        setMinimized={setMinimized}
      />
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        className="glass fixed z-50 overflow-hidden rounded-2xl shadow-2xl"
        style={{
          width: overlayConfig.size.width,
          height: overlayConfig.size.height,
          left: overlayConfig.position.includes('left') ? 20 : 'auto',
          right: overlayConfig.position.includes('right') ? 20 : 'auto',
          top: overlayConfig.position.includes('top') ? 20 : 'auto',
          bottom: overlayConfig.position.includes('bottom') ? 20 : 'auto',
          opacity: overlayConfig.opacity,
        }}
        onMouseDown={handleDragStart}
      >
        <div className="flex h-full flex-col">
          <div className="bg-[var(--bg-deep)]/50 flex h-10 items-center justify-between border-b border-[var(--border-subtle)] px-3">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'h-2.5 w-2.5 rounded-full',
                  connected ? 'bg-[var(--status-online)]' : 'bg-[var(--status-offline)]'
                )}
              />
              <span className="max-w-[150px] truncate text-sm font-medium text-[var(--text-primary)]">
                {channel?.name || dm?.recipients?.[0]?.username || 'Voice Channel'}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Tooltip content="Minimize" position="bottom">
                <button
                  className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  onClick={() => setMinimized(true)}
                  aria-label="Minimize"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </Tooltip>
              <Tooltip content="Close Overlay (Ctrl+Shift+`)" position="bottom">
                <button
                  className="hover:bg-[var(--danger)]/20 rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:text-[var(--danger)]"
                  onClick={() => setOverlayOpen(false)}
                  aria-label="Close overlay"
                >
                  <X className="h-4 w-4" />
                </button>
              </Tooltip>
            </div>
          </div>

          <div className="space-y-3 p-3">
            {showVoice && connected && <VoiceWidget speakingUsers={speakingUsers} />}

            {showText && (channel || dm) && (
              <TextWidget
                channel={channel}
                dm={dm}
                unreadCount={channel ? unreadCounts[channel.id] : unreadCounts[dm?.id || '']}
                mentionCount={channel ? mentionCounts[channel.id] : mentionCounts[dm?.id || '']}
              />
            )}

            {!connected && (
              <div className="py-6 text-center text-[var(--text-muted)]">
                <Headphones className="mx-auto mb-2 h-10 w-10 opacity-50" />
                <p className="text-sm">Not connected to voice</p>
                <button
                  className="mt-2 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-deep)] transition-colors hover:bg-[var(--accent-secondary)]"
                  onClick={() => {
                    /* Join voice */
                  }}
                >
                  Join Voice Channel
                </button>
              </div>
            )}
          </div>

          {connected && (
            <div className="bg-[var(--bg-deep)]/50 flex items-center justify-between border-t border-[var(--border-subtle)] p-3">
              <div className="flex items-center gap-1">
                <Tooltip content={selfMute ? 'Unmute' : 'Mute'} position="top">
                  <button
                    className={cn(
                      'rounded-lg p-2 transition-colors',
                      selfMute
                        ? 'bg-[var(--danger)]/20 text-[var(--danger)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    )}
                    onClick={toggleMute}
                  >
                    {selfMute ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                </Tooltip>
                <Tooltip content={selfDeaf ? 'Undeafen' : 'Deafen'} position="top">
                  <button
                    className={cn(
                      'rounded-lg p-2 transition-colors',
                      selfDeaf
                        ? 'bg-[var(--danger)]/20 text-[var(--danger)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    )}
                    onClick={toggleDeaf}
                  >
                    {selfDeaf ? (
                      <Headphones className="h-4 w-4 text-[var(--danger)]" />
                    ) : (
                      <Headphones className="h-4 w-4" />
                    )}
                  </button>
                </Tooltip>
                <Tooltip content={selfVideo ? 'Stop Video' : 'Start Video'} position="top">
                  <button
                    className={cn(
                      'rounded-lg p-2 transition-colors',
                      selfVideo
                        ? 'bg-[var(--accent-primary)] text-[var(--bg-deep)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    )}
                    onClick={toggleVideo}
                  >
                    {selfVideo ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                  </button>
                </Tooltip>
              </div>

              <div className="flex items-center gap-1">
                <Tooltip content="Voice Settings" position="top">
                  <button className="rounded-lg bg-[var(--bg-elevated)] p-2 text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]">
                    <Settings className="h-4 w-4" />
                  </button>
                </Tooltip>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function VoiceWidget({ speakingUsers }: { speakingUsers: any[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Voice
        </span>
        <span className="font-mono text-xs text-[var(--accent-primary)]">
          {speakingUsers.length} speaking
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {speakingUsers.length === 0 ? (
          <div className="w-full py-4 text-center text-[var(--text-muted)]">
            <Mic className="mx-auto mb-1 h-6 w-6 opacity-50" />
            <p className="text-xs">No one speaking</p>
          </div>
        ) : (
          speakingUsers.map(voiceState => (
            <motion.div
              key={voiceState.user_id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-[var(--accent-primary-dim)]/50 border-[var(--accent-primary)]/30 flex items-center gap-2 rounded-lg border px-2 py-1.5"
            >
              <div className="relative h-6 w-6 flex-shrink-0 overflow-hidden rounded-full">
                {voiceState.avatar_url ? (
                  <img
                    src={voiceState.avatar_url}
                    alt={voiceState.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[var(--accent-primary)] text-xs font-medium text-[var(--bg-deep)]">
                    {voiceState.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <motion.div
                  className="bg-[var(--accent-primary)]/40 absolute inset-0 rounded-full"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
              </div>
              <span className="max-w-[120px] truncate text-xs font-medium text-[var(--text-primary)]">
                {voiceState.username}
              </span>
              <VolumeIndicator volume={voiceState.volume} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

function VolumeIndicator({ volume }: { volume: number }) {
  const bars = 4;
  const activeBars = Math.max(1, Math.ceil(volume * bars));

  return (
    <div className="ml-1 flex h-5 items-end gap-0.5">
      {Array.from({ length: bars }, (_, i) => (
        <motion.div
          key={i}
          className={i < activeBars ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-default)]'}
          animate={{ height: `${(i + 1) * 20}%` }}
          transition={{ duration: 50, delay: i * 20 }}
          style={{ width: '2px', borderRadius: '1px', height: `${(i + 1) * 20}%` }}
        />
      ))}
    </div>
  );
}

function TextWidget({
  channel,
  dm,
  unreadCount = 0,
  mentionCount = 0,
}: {
  channel: any;
  dm: any;
  unreadCount?: number;
  mentionCount?: number;
}) {
  const lastMessage = channel?.lastMessage || dm?.lastMessage;

  return (
    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Messages
        </span>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <span className="rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 text-xs font-semibold text-[var(--bg-deep)]">
              {unreadCount}
            </span>
          )}
          {mentionCount > 0 && (
            <span className="rounded-full bg-[var(--danger)] px-1.5 py-0.5 text-xs font-semibold text-[var(--text-inverse)]">
              @{mentionCount}
            </span>
          )}
        </div>
      </div>

      {lastMessage ? (
        <div className="rounded-lg bg-[var(--bg-elevated)] p-2">
          <div className="mb-1 flex items-baseline gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {lastMessage.author?.username || 'Unknown'}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {new Date(lastMessage.created_at).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
          </div>
          <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">{lastMessage.content}</p>
        </div>
      ) : (
        <div className="py-4 text-center text-[var(--text-muted)]">
          <MessageSquare className="mx-auto mb-1 h-6 w-6 opacity-50" />
          <p className="text-xs">No messages yet</p>
        </div>
      )}
    </div>
  );
}
