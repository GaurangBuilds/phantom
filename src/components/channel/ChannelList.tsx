'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Hash,
  Volume2,
  Lock,
  MessageSquare,
  Plus,
  ChevronDown,
  ChevronUp,
  Settings,
  Bell,
  Pencil,
  Trash2,
  Copy,
  Eye,
  Hash as HashIcon,
  Speaker,
} from 'lucide-react';
import { useServerStore, useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuItem,
  ContextMenuSeparator,
} from '@/components/ui/ContextMenu';
import { CreateChannelModal } from '@/components/channel/CreateChannelModal';
import { ChannelItem } from '@/components/channel/ChannelItem';
import { CategoryItem } from '@/components/channel/CategoryItem';

export function ChannelList() {
  const { channels, currentServerId, currentChannelId, setCurrentChannel } = useServerStore();
  const { setActiveModal, setContextMenu } = useUIStore();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showCreateChannel, setShowCreateChannel] = useState(false);

  const serverChannels = currentServerId ? channels[currentServerId] || [] : [];

  useEffect(() => {
    if (serverChannels.length > 0) {
      const categories = serverChannels.filter(c => c.type === 4);
      const expanded = new Set(categories.map(c => c.id));
      setExpandedCategories(expanded);
    }
  }, [serverChannels]);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  };

  const handleCreateChannel = () => {
    setActiveModal('create-channel');
  };

  const textChannels = serverChannels.filter(c => c.type === 0 || c.type === 5 || c.type === 15);
  const voiceChannels = serverChannels.filter(c => c.type === 2 || c.type === 13);
  const categories = serverChannels.filter(c => c.type === 4);

  if (!currentServerId) {
    return (
      <div className="flex flex-1 items-center justify-center text-[var(--text-muted)]">
        <p className="text-sm">Select a server</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex h-10 items-center justify-between border-b border-[var(--border-subtle)] px-3">
        <h2 className="flex-1 truncate text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Channels
        </h2>
        <button
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200',
            'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          )}
          onClick={() => {
            setShowCreateChannel(true);
            setActiveModal('create-channel');
          }}
          aria-label="Create channel"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-2 py-2">
        {categories.length === 0 && textChannels.length > 0 && (
          <ChannelSection
            title="TEXT CHANNELS"
            channels={textChannels}
            currentChannelId={currentChannelId}
            onSelect={setCurrentChannel}
            onContextMenu={setContextMenu}
          />
        )}

        {categories.map(category => (
          <CategoryItem
            key={category.id}
            category={category}
            channels={serverChannels.filter(c => c.parent_id === category.id)}
            isExpanded={expandedCategories.has(category.id)}
            onToggle={toggleCategory}
            currentChannelId={currentChannelId}
            onSelect={setCurrentChannel}
            onContextMenu={setContextMenu}
          />
        ))}

        {categories.length === 0 && voiceChannels.length > 0 && (
          <ChannelSection
            title="VOICE CHANNELS"
            channels={voiceChannels}
            currentChannelId={currentChannelId}
            onSelect={setCurrentChannel}
            onContextMenu={setContextMenu}
            isVoice={true}
          />
        )}

        {categories.length > 0 && voiceChannels.some(c => !c.parent_id) && (
          <ChannelSection
            title="VOICE CHANNELS"
            channels={voiceChannels.filter(c => !c.parent_id)}
            currentChannelId={currentChannelId}
            onSelect={setCurrentChannel}
            onContextMenu={setContextMenu}
            isVoice={true}
          />
        )}
      </div>

      <CreateChannelModal />
    </div>
  );
}

function ChannelSection({
  title,
  channels,
  currentChannelId,
  onSelect,
  onContextMenu,
  isVoice = false,
}: {
  title: string;
  channels: any[];
  currentChannelId: string | null;
  onSelect: (id: string) => void;
  onContextMenu: (menu: any) => void;
  isVoice?: boolean;
}) {
  if (channels.length === 0) return null;

  return (
    <div>
      <div className="flex h-7 items-center px-2">
        <span className="flex-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {title}
        </span>
      </div>
      <div className="space-y-0.5 px-1">
        {channels.map(channel => (
          <ChannelItem
            key={channel.id}
            channel={channel}
            isActive={currentChannelId === channel.id}
            isVoice={isVoice}
            onClick={() => onSelect(channel.id)}
            onContextMenu={e => {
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
    </div>
  );
}
