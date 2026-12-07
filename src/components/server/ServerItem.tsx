'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hash, Lock, MessageSquare, Volume2, Globe } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { Server } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';

interface ServerItemProps {
  server: Server;
  isActive: boolean;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export function ServerItem({ server, isActive, onClick, onContextMenu }: ServerItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(true), 500);
    return () => clearTimeout(timer);
  }, [isHovered]);

  const getServerIcon = () => {
    if (server.icon_url) {
      return (
        <img
          src={server.icon_url}
          alt={server.name}
          className="w-full h-full rounded-xl object-cover"
          loading="lazy"
        />
      );
    }

    const firstLetter = server.name.charAt(0).toUpperCase();
    const colorIndex = server.name.charCodeAt(0) % 6;
    const colors = [
      'bg-gradient-to-br from-[#d4a843] to-[#c9b068]',
      'bg-gradient-to-br from-[#5865f2] to-[#4752c4]',
      'bg-gradient-to-br from-[#ed4245] to-[#c73639]',
      'bg-gradient-to-br from-[#3ba55d] to-[#2e8b47]',
      'bg-gradient-to-br from-[#faa81a] to-[#e09618]',
      'bg-gradient-to-br from-[#9b59b6] to-[#8e44ad]',
    ];

    return (
      <div className={cn('w-full h-full rounded-xl flex items-center justify-center font-display font-medium text-[var(--text-inverse)]', colors[colorIndex])}>
        {firstLetter}
      </div>
    );
  };

  const getChannelTypeIcon = (type: number) => {
    switch (type) {
      case 2: return <Volume2 className="w-3.5 h-3.5" />;
      case 4: return <Globe className="w-3.5 h-3.5" />;
      default: return <Hash className="w-3.5 h-3.5" />;
    }
  };

  return (
    <Tooltip content={server.name} open={showTooltip && isHovered && !isActive} position="right" offset={8}>
      <motion.button
        ref={buttonRef}
        className={cn(
          'relative flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
          'transition-all duration-200 ease-out',
          'overflow-visible',
          'data-[tauri-drag-region]:-webkit-app-region-no-drag',
          isActive
            ? 'bg-[var(--accent-primary-dim)] ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-deep)] scale-105'
            : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] hover:scale-105',
          isHovered && !isActive && 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
        )}
        onClick={onClick}
        onContextMenu={onContextMenu}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => { setIsHovered(false); setShowTooltip(false); }}
        aria-label={server.name}
        aria-current={isActive ? 'true' : 'false'}
        role="listitem"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={server.icon_url || 'initials'}
            initial={{ scale: 0.8, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.8, opacity: 0, rotate: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="relative w-8 h-8 rounded-xl overflow-hidden"
          >
            {getServerIcon()}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {server.unread_count && server.unread_count > 0 && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute -top-1 -right-1 min-w-[18px] h-5 bg-[var(--danger)] text-[var(--text-inverse)] text-xs font-semibold rounded-full flex items-center justify-center px-1.5"
            >
              {server.unread_count > 99 ? '99+' : server.unread_count}
            </motion.span>
          )}
        </AnimatePresence>

        {isActive && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            exit={{ scaleX: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--accent-primary)] rounded-r-full"
          />
        )}
      </motion.button>
    </Tooltip>
  );
}