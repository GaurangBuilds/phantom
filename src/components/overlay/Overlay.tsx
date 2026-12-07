'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Headphones, Video, VideoOff, Monitor, X, ChevronLeft, ChevronRight, Volume2, Settings, UserPlus, MessageSquare } from 'lucide-react';
import { useVoiceStore, useUIStore, useMessageStore, useAuthStore, useServerStore, useDMStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';

export function Overlay() {
  const { overlayConfig, overlayOpen, setOverlayOpen, setOverlayConfig } = useUIStore();
  const { connected, currentChannelId, voiceStates, selfMute, selfDeaf, selfVideo, selfStream, inputVolume, toggleMute, toggleDeaf, toggleVideo } = useVoiceStore();
  const { user } = useAuthStore();
  const { currentServerId } = useServerStore();
  const { currentDMId, dmChannels } = useDMStore();
  const { unreadCounts, mentionCounts } = useMessageStore();
  const [showVoice, setShowVoice] = useState(true);
  const [showText, setShowText] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });

  if (!overlayOpen || !overlayConfig.enabled) return null;

  const channel = currentServerId
    ? (useServerStore.getState().channels.get(currentServerId) || []).find((c) => c.id === currentChannelId)
    : null;

  const dm = currentDMId
    ? dmChannels.find((c) => c.id === currentDMId)
    : null;

  const speakingUsers = Array.from(voiceStates.values()).filter((v) => v.speaking && !v.self_mute);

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

  useEffect(() => {
    window.addEventListener('mousemove', handleDrag);
    window.addEventListener('mouseup', handleDragEnd);
    return () => {
      window.removeEventListener('mousemove', handleDrag);
      window.removeEventListener('mouseup', handleDragEnd);
    };
  }, [dragPos]);

  if (minimized) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed z-50 glass rounded-2xl p-2 shadow-lg"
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
            'p-2 rounded-xl flex items-center justify-center transition-all duration-200',
            connected ? 'bg-[var(--status-online)]/20 text-[var(--status-online)]' : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
          )}
          onClick={() => setMinimized(false)}
          aria-label="Expand overlay"
        >
          <Mic className="w-5 h-5" />
        </button>
      </motion.div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        className="fixed z-50 glass rounded-2xl shadow-2xl overflow-hidden"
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
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between h-10 px-3 bg-[var(--bg-deep)]/50 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <div className={cn(
              'w-2.5 h-2.5 rounded-full',
              connected ? 'bg-[var(--status-online)]' : 'bg-[var(--status-offline)]'
            )} />
            <span className="text-sm font-medium text-[var(--text-primary)] truncate max-w-[150px]">
              {channel?.name || dm?.recipients?.[0]?.username || 'Voice Channel'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Tooltip content="Minimize" position="bottom">
              <button
                className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                onClick={() => setMinimized(true)}
                aria-label="Minimize"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip content="Close Overlay (Ctrl+Shift+`)" position="bottom">
              <button
                className="p-1.5 rounded-lg hover:bg-[var(--danger)]/20 text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors"
                onClick={() => setOverlayOpen(false)}
                aria-label="Close overlay"
              >
                <X className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </div>

        <div className="p-3 space-y-3">
          {showVoice && connected && (
            <VoiceWidget speakingUsers={speakingUsers} />
          )}

          {showText && (channel || dm) && (
            <TextWidget
              channel={channel}
              dm={dm}
              unreadCount={channel ? unreadCounts.get(channel.id) : unreadCounts.get(dm?.id || '')}
              mentionCount={channel ? mentionCounts.get(channel.id) : mentionCounts.get(dm?.id || '')}
            />
          )}

          {!connected && (
            <div className="text-center py-6 text-[var(--text-muted)]">
              <Headphones className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Not connected to voice</p>
              <button
                className="mt-2 px-3 py-1.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] rounded-lg text-xs font-medium hover:bg-[var(--accent-secondary)] transition-colors"
                onClick={() => { /* Join voice */ }}
              >
                Join Voice Channel
              </button>
            </div>
          )}
        </div>

        {connected && (
          <div className="flex items-center justify-between p-3 bg-[var(--bg-deep)]/50 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-1">
              <Tooltip content={selfMute ? 'Unmute' : 'Mute'} position="top">
                <button
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    selfMute ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  )}
                  onClick={toggleMute}
                >
                  {selfMute ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              </Tooltip>
              <Tooltip content={selfDeaf ? 'Undeafen' : 'Deafen'} position="top">
                <button
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    selfDeaf ? 'bg-[var(--danger)]/20 text-[var(--danger)]' : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  )}
                  onClick={toggleDeaf}
                >
                  {selfDeaf ? <Headphones className="w-4 h-4 text-[var(--danger)]" /> : <Headphones className="w-4 h-4" />}
                </button>
              </Tooltip>
              <Tooltip content={selfVideo ? 'Stop Video' : 'Start Video'} position="top">
                <button
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    selfVideo ? 'bg-[var(--accent-primary)] text-[var(--bg-deep)]' : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  )}
                  onClick={toggleVideo}
                >
                  {selfVideo ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                </button>
              </Tooltip>
            </div>

            <div className="flex items-center gap-1">
              <Tooltip content="Voice Settings" position="top">
                <button className="p-2 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors">
                  <Settings className="w-4 h-4" />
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
        <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Voice
        </span>
        <span className="text-xs text-[var(--accent-primary)] font-mono">
          {speakingUsers.length} speaking
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {speakingUsers.length === 0 ? (
          <div className="w-full text-center py-4 text-[var(--text-muted)]">
            <Mic className="w-6 h-6 mx-auto mb-1 opacity-50" />
            <p className="text-xs">No one speaking</p>
          </div>
        ) : (
          speakingUsers.map((voiceState) => (
            <motion.div
              key={voiceState.user_id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 px-2 py-1.5 bg-[var(--accent-primary-dim)]/50 border border-[var(--accent-primary)]/30 rounded-lg"
            >
              <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
                {voiceState.avatar_url ? (
                  <img src={voiceState.avatar_url} alt={voiceState.username} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium text-xs">
                    {voiceState.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <motion.div
                  className="absolute inset-0 bg-[var(--accent-primary)]/40 rounded-full"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
              </div>
              <span className="text-xs font-medium text-[var(--text-primary)] truncate max-w-[120px]">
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
    <div className="flex items-end gap-0.5 h-5 ml-1">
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
        <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          Messages
        </span>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] text-xs font-semibold rounded-full">
              {unreadCount}
            </span>
          )}
          {mentionCount > 0 && (
            <span className="px-1.5 py-0.5 bg-[var(--danger)] text-[var(--text-inverse)] text-xs font-semibold rounded-full">
              @{mentionCount}
            </span>
          )}
        </div>
      </div>

      {lastMessage ? (
        <div className="p-2 bg-[var(--bg-elevated)] rounded-lg">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {lastMessage.author?.username || 'Unknown'}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {new Date(lastMessage.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
            {lastMessage.content}
          </p>
        </div>
      ) : (
        <div className="text-center py-4 text-[var(--text-muted)]">
          <MessageSquare className="w-6 h-6 mx-auto mb-1 opacity-50" />
          <p className="text-xs">No messages yet</p>
        </div>
      )}
    </div>
  );
}