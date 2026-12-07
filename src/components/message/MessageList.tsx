'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageItem } from './MessageItem';
import type { Message, User } from '@/types';
import { cn } from '@/utils/cn';

interface MessageListProps {
  messages: Message[];
  currentUser: User | null;
  onMessageContextMenu: (message: Message, e: React.MouseEvent) => void;
  onThreadClick: (message: Message) => void;
}

export function MessageList({ messages, currentUser, onMessageContextMenu, onThreadClick }: MessageListProps) {
  const groupedMessages = useMemo(() => {
    const groups: Array<{ date: string; messages: Message[] }> = [];
    let currentGroup: { date: string; messages: Message[] } | null = null;

    messages.forEach((message) => {
      const messageDate = new Date(message.created_at).toDateString();
      if (!currentGroup || currentGroup.date !== messageDate) {
        if (currentGroup) groups.push(currentGroup);
        currentGroup = { date: messageDate, messages: [] };
      }
      currentGroup.messages.push(message);
    });

    if (currentGroup) groups.push(currentGroup);
    return groups;
  }, [messages]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="flex flex-col gap-4">
      {groupedMessages.map((group, groupIndex) => (
        <motion.div
          key={group.date}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: groupIndex * 0.05 }}
          className="flex flex-col gap-2"
        >
          <div className="flex items-center gap-3 w-full">
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
            <span className="px-3 text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              {formatDate(group.date)}
            </span>
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>

          <AnimatePresence mode="popLayout">
            {group.messages.map((message, msgIndex) => (
              <MessageItem
                key={message.id}
                message={message}
                currentUser={currentUser}
                showAvatar={msgIndex === 0 || group.messages[msgIndex - 1]?.author_id !== message.author_id}
                showName={msgIndex === 0 || group.messages[msgIndex - 1]?.author_id !== message.author_id}
                onContextMenu={onMessageContextMenu}
                onThreadClick={onThreadClick}
                index={msgIndex}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  );
}