'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pin, MessageSquare, ChevronRight } from 'lucide-react';
import { useMessageStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import type { Message } from '@/types';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import twemoji from 'twemoji';

interface PinnedMessagesProps {
  channelId: string | null;
}

export function PinnedMessages({ channelId }: PinnedMessagesProps) {
  const { messages } = useMessageStore();
  const [pinnedMessages, setPinnedMessages] = useState<Message[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (channelId) {
      const channelMessages = messages[channelId] || [];
      const pinned = channelMessages
        .filter(m => m.pinned)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setPinnedMessages(pinned);
    }
  }, [channelId, messages]);

  if (!channelId || pinnedMessages.length === 0) return null;

  const renderContent = (content: string) => {
    return DOMPurify.sanitize(twemoji.parse(marked.parse(content) as string));
  };

  return (
    <>
      <Tooltip content={isOpen ? 'Hide pinned messages' : 'Show pinned messages'} position="right">
        <button
          className={cn(
            'flex-shrink-0 rounded-lg p-2 transition-colors',
            isOpen
              ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          )}
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Hide pinned messages' : 'Show pinned messages'}
          aria-expanded={isOpen}
        >
          <Pin className="h-5 w-5" />
        </button>
      </Tooltip>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, x: 20 }}
            animate={{ opacity: 1, height: 'auto', x: 0 }}
            exit={{ opacity: 0, height: 0, x: 20 }}
            className="fixed bottom-16 right-4 z-50 max-h-[60vh] w-96 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-base)] shadow-2xl"
            role="dialog"
            aria-label="Pinned messages"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="font-semibold text-[var(--text-primary)]">Pinned Messages</h3>
                <span className="rounded-full bg-[var(--bg-base)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                  {pinnedMessages.length}
                </span>
              </div>
              <button
                className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                onClick={() => setIsOpen(false)}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[50vh] space-y-3 overflow-y-auto p-3">
              {pinnedMessages.map(message => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 transition-colors hover:border-[var(--border-default)]"
                >
                  {message.author?.avatar_url ? (
                    <img
                      src={message.author.avatar_url}
                      alt={message.author.username}
                      className="h-8 w-8 flex-shrink-0 rounded-full"
                    />
                  ) : (
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] font-medium text-[var(--bg-deep)]">
                      {message.author?.username?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-baseline gap-2">
                      <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {message.author?.display_name || message.author?.username}
                      </span>
                      <span className="flex-shrink-0 text-xs text-[var(--text-muted)]">
                        {new Date(message.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="markdown line-clamp-3 text-sm text-[var(--text-secondary)]">
                      {renderContent(message.content || '')}
                    </div>
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {message.attachments.slice(0, 3).map(att => (
                          <a
                            key={att.id}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="max-w-[120px] truncate rounded bg-[var(--bg-base)] px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            {att.filename}
                          </a>
                        ))}
                        {message.attachments.length > 3 && (
                          <span className="px-2 py-1 text-xs text-[var(--text-muted)]">
                            +{message.attachments.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    className="flex-shrink-0 rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--accent-primary-dim)] hover:text-[var(--accent-primary)]"
                    onClick={() => {
                      /* Jump to message */
                    }}
                    aria-label="Jump to message"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </div>

            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <button className="w-full px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]">
                View all pinned messages
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
