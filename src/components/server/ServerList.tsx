'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Compass, Settings, ChevronDown, FolderPlus } from 'lucide-react';
import { useServerStore, useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';
import { CreateServerModal } from '@/components/server/CreateServerModal';
import { JoinServerModal } from '@/components/server/JoinServerModal';
import { ServerItem } from '@/components/server/ServerItem';

export function ServerList() {
  const { servers, currentServerId, setCurrentServer, addServer, removeServer } = useServerStore();
  const { setActiveModal, setContextMenu } = useUIStore();
  const [hoveredServer, setHoveredServer] = useState<string | null>(null);
  const [showCreateOptions, setShowCreateOptions] = useState(false);

  const handleCreateServer = () => {
    setActiveModal('create-server');
  };

  const handleJoinServer = () => {
    setActiveModal('join-server');
  };

  const handleAddServer = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowCreateOptions(!showCreateOptions);
  };

  return (
    <div className="flex flex-col h-full p-2">
      <div className="flex items-center justify-between h-10 px-1">
        <button
          className={cn(
            'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200',
            'hover:bg-[var(--accent-primary-dim)] hover:text-[var(--accent-primary)]',
            'text-[var(--text-muted)]',
            'data-[tauri-drag-region]:-webkit-app-region-drag'
          )}
          onClick={handleAddServer}
          aria-label="Add a server"
        >
          <Plus className="w-5 h-5" />
        </button>

        <AnimatePresence>
          {showCreateOptions && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-10 left-1 right-1 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl p-2 shadow-lg z-50"
            >
              <button
                className={cn(
                  'flex items-center gap-3 w-full px-3 py-2 rounded-lg',
                  'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]',
                  'transition-colors'
                )}
                onClick={() => { handleCreateServer(); setShowCreateOptions(false); }}
              >
                <FolderPlus className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>Create Server</span>
              </button>
              <button
                className={cn(
                  'flex items-center gap-3 w-full px-3 py-2 rounded-lg',
                  'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]',
                  'transition-colors'
                )}
                onClick={() => { handleJoinServer(); setShowCreateOptions(false); }}
              >
                <Compass className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>Join Server</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 pb-4" role="list" aria-label="Servers">
        {servers.map((server) => (
          <ServerItem
            key={server.id}
            server={server}
            isActive={currentServerId === server.id}
            onClick={() => setCurrentServer(server.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              setContextMenu({
                x: e.clientX,
                y: e.clientY,
                type: 'server',
                data: server,
              });
            }}
          />
        ))}

        <AnimatePresence>
          {servers.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center h-32 text-[var(--text-muted)] p-4"
            >
              <Compass className="w-12 h-12 mb-3 opacity-50" />
              <p className="text-center text-sm">No servers yet</p>
              <button
                onClick={handleCreateServer}
                className="mt-2 text-[var(--accent-primary)] hover:underline text-sm font-medium"
              >
                Create your first server
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-2">
        <button
          className={cn(
            'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 mx-auto',
            'hover:bg-[var(--bg-hover)] text-[var(--text-muted)]',
            'data-[tauri-drag-region]:-webkit-app-region-drag'
          )}
          onClick={() => setActiveModal('settings')}
          aria-label="User Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      <CreateServerModal onSuccess={addServer} />
      <JoinServerModal onSuccess={addServer} />
    </div>
  );
}