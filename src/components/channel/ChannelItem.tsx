'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Hash, Volume2, Lock, Bell, Pencil, Trash2, Copy, Eye, Speaker, MessageSquare } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Channel } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';

interface ChannelItemProps {
  channel: Channel;
  isActive: boolean;
  isVoice?: boolean;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export function ChannelItem({ channel, isActive, isVoice = false, onClick, onContextMenu }: ChannelItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(true), 300);
    return () => clearTimeout(timer);
  }, [isHovered]);

  const getChannelIcon = () => {
    if (channel.type === 2 || channel.type === 13) {
      return <Volume2 className="w-4 h-4" />;
    }
    if (channel.type === 5) {
      return <MessageSquare className="w-4 h-4" />;
    }
    if (channel.type === 15) {
      return <MessageSquare className="w-4 h-4" />;
    }
    if (channel.nsfw) {
      return <Lock className="w-3.5 h-3.5" />;
    }
    return <Hash className="w-4 h-4" />;
  };

  const getStatusIndicator = () => {
    if (channel.type === 2 || channel.type === 13) {
      return (
        <AnimatePresence>
          {channel.voiceStates && channel.voiceStates.length > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="ml-auto flex items-center gap-1 text-[var(--text-muted)] text-xs"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
              <span>{channel.voiceStates.length}</span>
            </motion.span>
          )}
        </AnimatePresence>
      );
    }
    return (
      <AnimatePresence>
        {channel.unread_count && channel.unread_count > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="ml-auto min-w-[18px] h-5 bg-[var(--accent-primary)] text-[var(--bg-deep)] text-xs font-semibold rounded-full flex items-center justify-center px-1.5"
          >
            {channel.unread_count > 99 ? '99+' : channel.unread_count}
          </motion.span>
        )}
      </AnimatePresence>
    );
  };

  return (
    <Tooltip content={channel.topic || `#${channel.name}`} open={showTooltip && isHovered && !isActive} position="right" offset={8}>
      <motion.button
        className={cn(
          'relative flex items-center gap-2 w-full px-2 py-1.5 rounded-lg',
          'transition-all duration-150 ease-out',
          'data-[tauri-drag-region]:-webkit-app-region-no-drag',
          isActive
            ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] font-medium'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
          isHovered && !isActive && 'bg-[var(--bg-hover)] text-[var(--text-primary)]',
          channel.nsfw && 'text-[var(--warning)]'
        )}
        onClick={onClick}
        onContextMenu={onContextMenu}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => { setIsHovered(false); setShowTooltip(false); }}
        aria-label={`#${channel.name}`}
        aria-current={isActive ? 'true' : 'false'}
        role="listitem"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); }}
      >
        <motion.span
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -4 }}
          className="flex-shrink-0 text-[var(--text-muted)]"
        >
          #{'#'}
        </motion.span>

        <motion.div
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 4 }}
          className="flex items-center gap-1.5 flex-1 min-w-0"
        >
          {getChannelIcon()}
          <span className="truncate font-medium text-sm">{channel.name}</span>
        </motion.div>

        {getStatusIndicator()}

        {isActive && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: 3 }}
            exit={{ width: 0 }}
            className="absolute left-0 top-1/2 -translate-y-1/2 h-6 bg-[var(--accent-primary)] rounded-r-full"
          />
        )}

        <AnimatePresence>
          {isHovered && !isActive && !isVoice && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <button className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="Edit channel">
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </Tooltip>
  );
}

import { useState, useEffect } from 'react';