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
      const channelMessages = messages.get(channelId) || [];
      const pinned = channelMessages.filter((m) => m.pinned).sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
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
            'p-2 rounded-lg transition-colors flex-shrink-0',
            isOpen
              ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          )}
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Hide pinned messages' : 'Show pinned messages'}
          aria-expanded={isOpen}
        >
          <Pin className="w-5 h-5" />
        </button>
      </Tooltip>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, x: 20 }}
            animate={{ opacity: 1, height: 'auto', x: 0 }}
            exit={{ opacity: 0, height: 0, x: 20 }}
            className="fixed bottom-16 right-4 z-50 w-96 max-h-[60vh] bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl shadow-2xl overflow-hidden"
            role="dialog"
            aria-label="Pinned messages"
          >
            <div className="flex items-center justify-between p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-2">
                <Pin className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="font-semibold text-[var(--text-primary)]">Pinned Messages</h3>
                <span className="text-xs text-[var(--text-muted)] bg-[var(--bg-base)] px-2 py-0.5 rounded-full">
                  {pinnedMessages.length}
                </span>
              </div>
              <button
                className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                onClick={() => setIsOpen(false)}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto p-3 space-y-3">
              {pinnedMessages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex gap-3 p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg hover:border-[var(--border-default)] transition-colors"
                >
                  {message.author?.avatar_url ? (
                    <img src={message.author.avatar_url} alt={message.author.username} className="w-8 h-8 rounded-full flex-shrink-0" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium flex-shrink-0">
                      {message.author?.username?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="font-medium text-sm text-[var(--text-primary)] truncate">
                        {message.author?.display_name || message.author?.username}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] flex-shrink-0">
                        {new Date(message.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <div className="markdown text-sm text-[var(--text-secondary)] line-clamp-3">
                      {renderContent(message.content || '')}
                    </div>
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {message.attachments.slice(0, 3).map((att) => (
                          <a key={att.id} href={att.url} target="_blank" rel="noopener noreferrer" className="px-2 py-1 text-xs bg-[var(--bg-base)] rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] truncate max-w-[120px]">
                            {att.filename}
                          </a>
                        ))}
                        {message.attachments.length > 3 && (
                          <span className="px-2 py-1 text-xs text-[var(--text-muted)]">+{message.attachments.length - 3} more</span>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-primary-dim)] transition-colors flex-shrink-0"
                    onClick={() => { /* Jump to message */ }}
                    aria-label="Jump to message"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </div>

            <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <button className="w-full px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                View all pinned messages
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}