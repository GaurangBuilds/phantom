'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, Reply, MoreVertical } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Message } from '@/types';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';

interface ThreadSidebarProps {
  message: Message;
  onClose: () => void;
}

export function ThreadSidebar({ message, onClose }: ThreadSidebarProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    // Fetch thread messages
    if (message.thread?.messages) {
      setMessages(message.thread.messages);
    }
  }, [message]);

  const handleSend = (content: string) => {
    // Send thread reply
    setNewMessage('');
  };

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed inset-y-0 right-0 z-50 bg-[var(--bg-base)] border-l border-[var(--border-subtle)] flex flex-col w-96 max-w-[calc(100%-200px)]"
        role="complementary"
        aria-label="Thread"
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-[var(--border-subtle)]">
          <button
            className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            onClick={onClose}
            aria-label="Close thread"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 flex items-center justify-center">
            <h2 className="font-semibold text-[var(--text-primary)] truncate px-4">
              Thread
            </h2>
          </div>
          <div className="w-10" />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            <div className="flex items-start gap-3">
              {message.author?.avatar_url ? (
                <img src={message.author.avatar_url} alt={message.author.username} className="w-8 h-8 rounded-full flex-shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium flex-shrink-0">
                  {message.author?.username?.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {message.author?.display_name || message.author?.username}
                  </span>
                </div>
                <div className="mt-1 markdown text-sm text-[var(--text-secondary)]">
                  {message.content}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <MessageList
              messages={messages}
              currentUser={null}
              onMessageContextMenu={() => {}}
              onThreadClick={() => {}}
            />
          </div>

          <MessageInput
            channelId={null}
            dmChannelId={null}
            onSend={handleSend}
          />
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}