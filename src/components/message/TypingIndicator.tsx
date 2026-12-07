'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import type { TypingIndicator } from '@/types';

interface TypingIndicatorProps {
  users: TypingIndicator[];
  currentUserId: string | null;
}

export function TypingIndicator({ users, currentUserId }: TypingIndicatorProps) {
  const otherUsers = users.filter((u) => u.user_id !== currentUserId);
  if (otherUsers.length === 0) return null;

  const getText = () => {
    const first = otherUsers[0];
    const second = otherUsers[1];
    if (!first) return 'Someone is typing...';
    if (otherUsers.length === 1) {
      return `${first.user_id} is typing...`;
    }
    if (otherUsers.length === 2 && second) {
      return `${first.user_id} and ${second.user_id} are typing...`;
    }
    return `${first.user_id} and ${otherUsers.length - 1} others are typing...`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={cn(
        'flex items-center gap-2 px-4 py-1 text-sm text-[var(--text-muted)]',
        'animate-typing'
      )}
      role="status"
      aria-live="polite"
    >
      <span className="flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '0ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '150ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '300ms' }} />
      </span>
      <span>{getText()}</span>
    </motion.div>
  );
}