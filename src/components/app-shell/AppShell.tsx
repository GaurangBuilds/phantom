'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ServerList } from '@/components/server/ServerList';
import { ChannelList } from '@/components/channel/ChannelList';
import { ChatArea } from '@/components/message/ChatArea';
import { RightSidebar } from '@/components/app-shell/RightSidebar';
import { UserPanel } from '@/components/app-shell/UserPanel';
import { SearchBar } from '@/components/app-shell/SearchBar';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { FriendList } from '@/components/friend/FriendList';
import { useServerStore, useUIStore, useDMStore, useFriendStore } from '@/store';
import { cn } from '@/utils/cn';

declare global {
  interface Window {
    __TAURI__?: any;
  }
}

export function AppShell() {
  const { sidebarOpen, rightSidebarOpen, overlayOpen, theme, setTheme } = useUIStore();
  const { currentServerId, currentChannelId, currentDMId, servers } = useServerStore();
  const { dmChannels } = useDMStore();
  const { pendingRequests } = useFriendStore();
  const { friendsSidebarOpen } = useFriendStore();
  const [windowBounds, setWindowBounds] = useState({ width: 1280, height: 800 });
  const [dragRegion, setDragRegion] = useState<{ x: number; y: number } | null>(null);
  const appRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateBounds = () => {
      setWindowBounds({ width: window.innerWidth, height: window.innerHeight });
    };
    updateBounds();
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      root.classList.remove('dark', 'light');
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
      } else {
        root.classList.add(theme);
      }
    }
  }, [theme]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('drag-region')) {
      setDragRegion({ x: e.clientX, y: e.clientY });
    }
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragRegion]);

  return (
    <motion.div
      ref={appRef}
      className={cn(
        'flex h-screen w-screen overflow-hidden bg-[var(--bg-base)]',
        'data-[tauri-drag-region]:-webkit-app-region-drag'
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      onMouseDown={handleMouseDown}
    >
      <div className="flex-1 flex flex-col overflow-hidden">
        <SearchBar />

        <div className="flex-1 flex overflow-hidden">
          {/* Friends Sidebar (Left) */}
          <AnimatePresence mode="wait">
            {friendsSidebarOpen && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 280, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="flex-shrink-0 bg-[var(--bg-deep)] border-r border-[var(--border-subtle)] flex flex-col"
                style={{ width: 280 }}
              >
                <FriendList />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Servers Sidebar (Left) */}
          <AnimatePresence mode="wait">
            {sidebarOpen && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 72, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="flex-shrink-0 bg-[var(--bg-deep)] border-r border-[var(--border-subtle)] flex flex-col"
                style={{ width: 72 }}
              >
                <ServerList />
              </motion.aside>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {(currentServerId || currentDMId) && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 240, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut', delay: 0.05 }}
                className="flex-shrink-0 bg-[var(--bg-base)] border-r border-[var(--border-subtle)] flex flex-col"
                style={{ width: 240 }}
              >
                <ChannelList />
              </motion.aside>
            )}
          </AnimatePresence>

          <main className="flex-1 flex flex-col overflow-hidden min-w-0">
            <ChatArea />
          </main>

          <AnimatePresence mode="wait">
            {rightSidebarOpen && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 240, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="flex-shrink-0 bg-[var(--bg-base)] border-l border-[var(--border-subtle)]"
                style={{ width: 240 }}
              >
                <RightSidebar />
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      <UserPanel />

      <CommandPalette />
    </motion.div>
  );
}

function handleMouseMove(e: MouseEvent) {}
function handleMouseUp() {}