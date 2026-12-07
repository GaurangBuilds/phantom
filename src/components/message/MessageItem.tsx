'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Reply, Flag, Pin, Trash2, Edit2, Copy, Link, MoreVertical, ChevronDown, MessageSquare, Heart, Smile } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Message, User } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';
import { formatDistanceToNow } from 'date-fns';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import twemoji from 'twemoji';

interface MessageItemProps {
  message: Message;
  currentUser: User | null;
  showAvatar: boolean;
  showName: boolean;
  onContextMenu: (message: Message, e: React.MouseEvent) => void;
  onThreadClick: (message: Message) => void;
  index: number;
}

export function MessageItem({ message, currentUser, showAvatar, showName, onContextMenu, onThreadClick, index }: MessageItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [reactionEmoji, setReactionEmoji] = useState<string>('');
  const messageRef = useRef<HTMLDivElement>(null);
  const isOwn = currentUser && message.author_id === currentUser.id;

  const renderContent = () => {
    if (message.type === 19) { // REPLY
      return (
        <div className="flex flex-col gap-1">
          {message.reference && (
            <div className="relative pl-3 border-l border-[var(--accent-primary)] bg-[var(--bg-hover)] rounded-r-md p-2 text-sm">
              <span className="text-[var(--text-muted)]">Replying to</span>
              <span className="font-medium text-[var(--text-primary)] ml-1">{message.reference.author?.username || 'Unknown'}</span>
              <p className="text-[var(--text-secondary)] truncate mt-1">{message.reference.content}</p>
            </div>
          )}
          <div className={cn('markdown', isOwn && 'text-[var(--text-primary)]')}>
            {DOMPurify.sanitize(twemoji.parse(marked.parse(message.content || '') as string))}
          </div>
        </div>
      );
    }

    if (message.type === 7) { // USER_JOIN
      return (
        <div className="text-sm text-[var(--text-muted)] italic">
          {message.content}
        </div>
      );
    }

    return (
      <div className={cn('markdown', isOwn && 'text-[var(--text-primary)]')}>
        {DOMPurify.sanitize(twemoji.parse(marked.parse(message.content || '') as string))}
      </div>
    );
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    if (diff < 24 * 60 * 60 * 1000) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleReactionClick = (emoji: string) => {
    setReactionEmoji(emoji);
    // Add reaction via API
  };

  return (
    <ContextMenuTrigger>
      <motion.div
        ref={messageRef}
        className={cn(
          'group relative flex gap-3 px-4 py-1.5',
          'transition-colors duration-150',
          'hover:bg-[var(--bg-hover)]',
          isOwn && 'bg-[var(--accent-primary-dim)]/30'
        )}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.02 }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onContextMenu={(e) => onContextMenu(message, e)}
        role="article"
        aria-label={`Message from ${message.author?.username || 'Unknown'} at ${formatTime(message.created_at)}`}
      >
        {showAvatar && message.author && (
          <div className="flex-shrink-0 mt-1">
            {message.author.avatar_url ? (
              <img
                src={message.author.avatar_url}
                alt={message.author.username}
                className="w-8 h-8 rounded-full"
                loading="lazy"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium">
                {message.author.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        )}

        {!showAvatar && (
          <div className="flex-shrink-0 w-8 mt-1" />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            {showName && message.author && (
              <span className="font-semibold text-[var(--text-primary)]">{message.author.display_name || message.author.username}</span>
            )}

            <Tooltip content={formatTime(message.created_at)} position="top">
              <time className="text-xs text-[var(--text-muted)] whitespace-nowrap" dateTime={message.created_at}>
                {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
              </time>
            </Tooltip>

            {message.pinned && (
              <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)] flex-shrink-0" />
            )}

            {message.edited_at && (
              <span className="text-xs text-[var(--text-muted)]">(edited)</span>
            )}
          </div>

          <div className="mt-1">{renderContent()}</div>

          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {message.attachments.map((attachment) => (
                <AttachmentItem key={attachment.id} attachment={attachment} />
              ))}
            </div>
          )}

          {message.reactions && message.reactions.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {message.reactions.map((reaction) => (
                <ReactionButton
                  key={`${reaction.emoji}-${reaction.user_id}`}
                  reaction={reaction}
                  isOwn={reaction.me ?? false}
                  onClick={() => handleReactionClick(reaction.emoji)}
                />
              ))}
              <button
                className="flex items-center justify-center w-5 h-5 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
                onClick={() => setShowReactions(true)}
                aria-label="Add reaction"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>
          )}

          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              >
                <Tooltip content="Reply" position="right">
                  <button
                    className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] pointer-events-auto"
                    onClick={() => onThreadClick(message)}
                    aria-label="Reply"
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                </Tooltip>
                <Tooltip content="Add Reaction" position="right">
                  <button
                    className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] pointer-events-auto"
                    onClick={() => setShowReactions(true)}
                    aria-label="Add reaction"
                  >
                    <Heart className="w-4 h-4" />
                  </button>
                </Tooltip>
                {isOwn && (
                  <>
                    <Tooltip content="Edit" position="right">
                      <button
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] pointer-events-auto"
                        aria-label="Edit message"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
                    <Tooltip content="Delete" position="right">
                      <button
                        className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--danger)] pointer-events-auto"
                        aria-label="Delete message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </ContextMenuTrigger>
  );
}

function AttachmentItem({ attachment }: { attachment: any }) {
  const isImage = attachment.content_type?.startsWith('image/');
  const isVideo = attachment.content_type?.startsWith('video/');

  if (isImage) {
    return (
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="relative group">
        <img
          src={attachment.url}
          alt={attachment.filename}
          className="max-w-[300px] max-h-[300px] rounded-lg object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>
      </a>
    );
  }

  if (isVideo) {
    return (
      <video src={attachment.url} controls className="max-w-[400px] rounded-lg" />
    );
  }

  return (
    <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] max-w-[300px]">
      <svg className="w-8 h-8 text-[var(--text-muted)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
      </svg>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{attachment.filename}</p>
        <p className="text-xs text-[var(--text-muted)]">{(attachment.size / 1024).toFixed(1)} KB</p>
      </div>
    </a>
  );
}

function ReactionButton({ reaction, isOwn, onClick }: { reaction: any; isOwn: boolean; onClick: () => void }) {
  const isUnicode = reaction.emoji.length <= 2 || /[\u{1F300}-\u{1F9FF}]/u.test(reaction.emoji);

  return (
    <button
      className={cn(
        'flex items-center gap-1 px-2 py-0.5 rounded-full text-sm transition-all duration-150',
        'hover:scale-105',
        isOwn
          ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] border border-[var(--accent-primary)]'
          : 'bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--accent-primary-dim)]'
      )}
      onClick={onClick}
      aria-label={`${reaction.emoji} ${reaction.count} reactions`}
    >
      <span className={cn(isUnicode ? 'text-base' : 'text-xs')}>
        {isUnicode ? reaction.emoji : <img src={reaction.emoji} alt={reaction.emoji} className="w-4 h-4" />}
      </span>
      {reaction.count > 1 && <span className="font-medium">{reaction.count}</span>}
    </button>
  );
}