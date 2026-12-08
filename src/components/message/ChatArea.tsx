'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Paperclip,
  Smile,
  Gift,
  Mic,
  Video,
  Monitor,
  Hash,
  ChevronDown,
  Send,
  MoreVertical,
  Reply,
  Flag,
  Pin,
  Trash2,
  Edit2,
  Copy,
  Link,
} from 'lucide-react';
import {
  useServerStore,
  useMessageStore,
  useDMStore,
  useVoiceStore,
  useUIStore,
  useAuthStore,
} from '@/store';
import { cn } from '@/utils/cn';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import { ThreadSidebar } from './ThreadSidebar';
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuItem,
  ContextMenuSeparator,
} from '@/components/ui/ContextMenu';
import { Tooltip } from '@/components/ui/Tooltip';
import { EmojiPicker } from '@/components/emoji/EmojiPicker';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

export function ChatArea() {
  const { currentChannelId, currentServerId } = useServerStore();
  const { currentDMId, dmChannels } = useDMStore();
  const { messages, optimisticMessages, typingUsers, setUnreadCount, clearUnreadCount } =
    useMessageStore();
  const { setRightSidebarOpen, rightSidebarOpen } = useUIStore();
  const { user } = useAuthStore();
  const { selfMute, selfDeaf, selfVideo, selfStream } = useVoiceStore();
  const [showThread, setShowThread] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const channelMessages = currentChannelId
    ? (messages[currentChannelId] || []).concat(
        Object.values(optimisticMessages).filter(m => m.channel_id === currentChannelId)
      )
    : [];

  const dmMessages = currentDMId
    ? (messages[currentDMId] || []).concat(
        Object.values(optimisticMessages).filter(m => m.channel_id === currentDMId)
      )
    : [];

  const allMessages = [...channelMessages, ...dmMessages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const typingInChannel = currentChannelId
    ? typingUsers[currentChannelId] || []
    : currentDMId
      ? typingUsers[currentDMId] || []
      : [];

  useEffect(() => {
    if (currentChannelId) clearUnreadCount(currentChannelId);
    if (currentDMId) clearUnreadCount(currentDMId);
    scrollToBottom();
  }, [currentChannelId, currentDMId, clearUnreadCount]);

  useEffect(() => {
    scrollToBottom();
  }, [allMessages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollTop === 0) {
      // Load more messages
    }
  };

  if (!currentChannelId && !currentDMId) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-[var(--bg-base)]">
        <div className="flex flex-1 items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-8 text-center"
          >
            <Hash className="mx-auto mb-4 h-16 w-16 text-[var(--border-subtle)]" />
            <h2 className="mb-2 text-xl font-light text-[var(--text-secondary)]">
              No channel selected
            </h2>
            <p className="text-[var(--text-muted)]">
              Select a channel from the sidebar to start chatting
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  const currentChannel = currentChannelId
    ? (useServerStore.getState().channels[currentServerId || ''] || []).find(
        c => c.id === currentChannelId
      )
    : null;

  const currentDM = currentDMId ? dmChannels.find(c => c.id === currentDMId) : null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[var(--bg-base)]">
      <ChannelHeader
        channel={currentChannel}
        dm={currentDM}
        onThreadClick={() => setShowThread(true)}
      />

      <div
        ref={containerRef}
        className="flex-1 space-y-2 overflow-y-auto p-4"
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-label={currentChannel?.name || currentDM?.recipients?.[0]?.username || 'Chat'}
      >
        <MessageList
          messages={allMessages}
          currentUser={user}
          onMessageContextMenu={(message, e) => {
            e.preventDefault();
            setSelectedMessage(message);
            useUIStore.getState().setContextMenu({
              x: e.clientX,
              y: e.clientY,
              type: 'message',
              data: message,
            });
          }}
          onThreadClick={message => {
            setSelectedMessage(message);
            setShowThread(true);
          }}
        />

        <TypingIndicator users={typingInChannel} currentUserId={user?.id ?? null} />

        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        channelId={currentChannelId}
        dmChannelId={currentDMId}
        onSend={content => {
          // Message sent via store
        }}
      />

      <AnimatePresence>
        {showThread && selectedMessage && (
          <ThreadSidebar
            message={selectedMessage}
            onClose={() => {
              setShowThread(false);
              setSelectedMessage(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ChannelHeader({
  channel,
  dm,
  onThreadClick,
}: {
  channel: any;
  dm: any;
  onThreadClick: () => void;
}) {
  const { currentChannelId, currentServerId } = useServerStore();
  const { setRightSidebarOpen } = useUIStore();
  const { selfMute, selfDeaf, selfVideo, selfStream } = useVoiceStore();
  const [showPins, setShowPins] = useState(false);

  if (channel) {
    return (
      <div className="flex h-14 items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] px-4">
        <div className="flex items-center gap-2">
          {channel.type === 2 || channel.type === 13 ? (
            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            </span>
          ) : channel.type === 5 ? (
            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </span>
          ) : channel.type === 15 ? (
            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </span>
          ) : (
            <Hash className="h-5 w-5 text-[var(--text-muted)]" />
          )}
          <h1 className="truncate font-semibold text-[var(--text-primary)]">
            {channel.type === 2 || channel.type === 13 ? '' : '#'} {channel.name}
          </h1>
          {channel.topic && (
            <span className="max-w-[300px] truncate text-sm text-[var(--text-muted)]">
              {channel.topic}
            </span>
          )}
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-1">
          <Tooltip content="Pinned Messages" position="bottom">
            <button
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
              onClick={() => {
                setShowPins(true);
                setRightSidebarOpen(true);
              }}
              aria-label="Pinned messages"
            >
              <Pin className="h-5 w-5" />
            </button>
          </Tooltip>

          <Tooltip content="Channel Settings" position="bottom">
            <button
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
              onClick={() => {
                setRightSidebarOpen(true);
              }}
              aria-label="Channel settings"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </Tooltip>
        </div>
      </div>
    );
  }

  if (dm) {
    const otherUser = dm.recipients?.find((u: any) => u.id !== useAuthStore.getState().user?.id);
    return (
      <div className="flex h-14 items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] px-4">
        <div className="flex items-center gap-2">
          {otherUser?.avatar_url ? (
            <img
              src={otherUser.avatar_url}
              alt={otherUser.username}
              className="h-8 w-8 rounded-full"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-primary)] font-medium text-[var(--bg-deep)]">
              {otherUser?.username?.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate font-semibold text-[var(--text-primary)]">
              {otherUser?.username || dm.name || 'Direct Message'}
            </h1>
            {otherUser && (
              <span
                className={cn(
                  'flex items-center gap-1 text-xs',
                  otherUser.status === 'online' && 'text-[var(--status-online)]',
                  otherUser.status === 'idle' && 'text-[var(--status-idle)]',
                  otherUser.status === 'dnd' && 'text-[var(--status-dnd)]',
                  otherUser.status === 'offline' && 'text-[var(--status-offline)]'
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    otherUser.status === 'online' && 'bg-[var(--status-online)]',
                    otherUser.status === 'idle' && 'bg-[var(--status-idle)]',
                    otherUser.status === 'dnd' && 'bg-[var(--status-dnd)]',
                    otherUser.status === 'offline' && 'bg-[var(--status-offline)]'
                  )}
                />
                {otherUser.status === 'online' && 'Online'}
                {otherUser.status === 'idle' && 'Idle'}
                {otherUser.status === 'dnd' && 'Do Not Disturb'}
                {otherUser.status === 'offline' && 'Offline'}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-1">
          <Tooltip content="Call" position="bottom">
            <button className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
            </button>
          </Tooltip>
          <Tooltip content="Video Call" position="bottom">
            <button className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
              <Video className="h-5 w-5" />
            </button>
          </Tooltip>
          <Tooltip content="DM Settings" position="bottom">
            <button className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </Tooltip>
        </div>
      </div>
    );
  }

  return null;
}
