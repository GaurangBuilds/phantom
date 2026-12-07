'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, Hash, Volume2, Lock, Settings, Pencil, Trash2, Bell, Copy, Eye } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Channel } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';

interface CategoryItemProps {
  category: Channel;
  channels: Channel[];
  isExpanded: boolean;
  onToggle: (categoryId: string) => void;
  currentChannelId: string | null;
  onSelect: (id: string) => void;
  onContextMenu: (menu: any) => void;
}

export function CategoryItem({ category, channels, isExpanded, onToggle, currentChannelId, onSelect, onContextMenu }: CategoryItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(true), 300);
    return () => clearTimeout(timer);
  }, [isHovered]);

  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5 || c.type === 15);
  const voiceChannels = channels.filter((c) => c.type === 2 || c.type === 13);

  return (
    <div className="space-y-0.5">
      <Tooltip content={category.name} open={showTooltip && isHovered} position="right" offset={8}>
        <motion.button
          className={cn(
            'relative flex items-center gap-2 w-full px-2 py-1.5 rounded-lg',
            'transition-all duration-150 ease-out',
            'data-[tauri-drag-region]:-webkit-app-region-no-drag',
            'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
            isHovered && 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
          )}
          onClick={() => onToggle(category.id)}
          onContextMenu={(e) => {
            e.preventDefault();
            onContextMenu({
              x: e.clientX,
              y: e.clientY,
              type: 'category',
              data: category,
            });
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => { setIsHovered(false); setShowTooltip(false); }}
          aria-label={category.name}
          aria-expanded={isExpanded}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onToggle(category.id); }}
        >
          <motion.span
            animate={{ rotate: isExpanded ? 90 : 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="flex-shrink-0 text-[var(--text-muted)]"
          >
            <ChevronRight className="w-4 h-4" />
          </motion.span>

          <span className="flex-1 truncate font-semibold text-sm uppercase tracking-wide">
            {category.name}
          </span>

          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-1"
              >
                <button className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="Edit category">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </Tooltip>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pl-6 space-y-0.5 overflow-hidden"
          >
            {textChannels.length > 0 && (
              <>
                <div className="flex items-center h-6 px-1">
                  <span className="text-[2px] font-semibold text-[var(--text-muted)] uppercase tracking-wider text-xs">
                    TEXT CHANNELS
                  </span>
                </div>
                <div className="space-y-0.5">
                  {textChannels.map((channel) => (
                    <ChannelItem
                      key={channel.id}
                      channel={channel}
                      isActive={currentChannelId === channel.id}
                      onClick={() => onSelect(channel.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onContextMenu({
                          x: e.clientX,
                          y: e.clientY,
                          type: 'channel',
                          data: channel,
                        });
                      }}
                    />
                  ))}
                </div>
              </>
            )}

            {voiceChannels.length > 0 && (
              <>
                <div className="flex items-center h-6 px-1">
                  <span className="text-[2px] font-semibold text-[var(--text-muted)] uppercase tracking-wider text-xs">
                    VOICE CHANNELS
                  </span>
                </div>
                <div className="space-y-0.5">
                  {voiceChannels.map((channel) => (
                    <ChannelItem
                      key={channel.id}
                      channel={channel}
                      isActive={currentChannelId === channel.id}
                      isVoice={true}
                      onClick={() => onSelect(channel.id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onContextMenu({
                          x: e.clientX,
                          y: e.clientY,
                          type: 'channel',
                          data: channel,
                        });
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { ChannelItem } from './ChannelItem';