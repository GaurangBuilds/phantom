'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, MessageSquare, Bell, Pin, Shield, Star, Crown, Settings, Hash, Volume2, Lock, Globe, Edit2, Trash2, Copy, Eye, Plus, ChevronDown } from 'lucide-react';
import { useServerStore, useUIStore, useMessageStore, useVoiceStore, useAuthStore } from '@/store';
import { cn } from '@/utils/cn';
import type { UserStatus } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';
import { VoiceUserList } from '@/components/voice/VoiceUserList';
import { PinnedMessages } from '@/components/message/PinnedMessages';

export function RightSidebar() {
  const { currentServerId, currentChannelId, channels, serverMembers, roles } = useServerStore();
  const { rightSidebarOpen } = useUIStore();
  const { voiceStates } = useVoiceStore();
  const [activeTab, setActiveTab] = useState<'members' | 'pins' | 'mentions' | 'files' | 'settings'>('members');

  const channel = currentChannelId
    ? (channels.get(currentServerId || '') || []).find((c) => c.id === currentChannelId)
    : null;

  const members = currentServerId ? Array.from(serverMembers.get(currentServerId)?.values() || []) : [];

  if (!currentServerId && !currentChannelId) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--text-muted)]">
        <p className="text-sm">Select a channel</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      className="flex flex-col h-full bg-[var(--bg-base)]"
    >
      <div className="flex items-center justify-between h-12 px-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1">
          {['members', 'pins', 'mentions', 'files'].map((tab) => (
            <button
              key={tab}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                activeTab === tab
                  ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              )}
              onClick={() => setActiveTab(tab as any)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
        <button
          className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          onClick={() => useUIStore.getState().setRightSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'members' && (
          <MembersTab
            members={members}
            voiceStates={voiceStates}
            channel={channel}
            currentServerId={currentServerId}
          />
        )}

        {activeTab === 'pins' && (
          <PinnedMessages channelId={currentChannelId} />
        )}

        {activeTab === 'mentions' && (
          <MentionsTab />
        )}

        {activeTab === 'files' && (
          <FilesTab />
        )}

        {activeTab === 'settings' && channel && (
          <ChannelSettingsTab channel={channel} />
        )}
      </div>
    </motion.div>
  );
}

function MembersTab({
  members,
  voiceStates,
  channel,
  currentServerId,
}: {
  members: any[];
  voiceStates: Map<string, any>;
  channel: any;
  currentServerId: string | null;
}) {
  const [filter, setFilter] = useState('');
  const [showOffline, setShowOffline] = useState(true);

  const filteredMembers = members.filter((member) => {
    const user = member.user;
    if (!user) return false;
    if (!showOffline && user.status === 'offline') return false;
    if (filter && !user.username.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  const onlineMembers = filteredMembers.filter((m) => m.user?.status !== 'offline');
  const offlineMembers = filteredMembers.filter((m) => m.user?.status === 'offline');

  return (
    <div className="p-3 space-y-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter members..."
          className="flex-1 px-3 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none"
        />
        <label className="flex items-center gap-1.5 text-sm text-[var(--text-muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={showOffline}
            onChange={(e) => setShowOffline(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent-primary)] rounded border-[var(--border-default)] bg-[var(--bg-elevated)]"
          />
          Offline
        </label>
      </div>

      {onlineMembers.length > 0 && (
        <div className="space-y-1">
          <div className="px-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Online ({onlineMembers.length})
          </div>
          <VoiceUserList isOpen={true} onClose={() => {}} voiceStates={voiceStates} currentChannelId={channel?.id || null} localUserId={useAuthStore.getState().user?.id || null} />
        </div>
      )}

      {showOffline && offlineMembers.length > 0 && (
        <div className="space-y-1">
          <div className="px-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Offline ({offlineMembers.length})
          </div>
          <div className="space-y-0.5">
            {offlineMembers.map((member) => (
              <MemberItem key={member.user_id} member={member} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MemberItem({ member }: { member: any }) {
  const user = member.user;
  const statusColors: Record<UserStatus, string> = {
    online: 'var(--status-online)',
    idle: 'var(--status-idle)',
    dnd: 'var(--status-dnd)',
    offline: 'var(--status-offline)',
    invisible: 'var(--status-offline)',
  };

  return (
    <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors">
      <div className="relative w-8 h-8 rounded-full flex-shrink-0 overflow-hidden">
        {user?.avatar_url ? (
          <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-[var(--accent-primary)] flex items-center justify-center text-[var(--bg-deep)] font-medium">
            {user?.username?.charAt(0).toUpperCase()}
          </div>
        )}
        <span className={cn('absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-base)]', `bg-[${statusColors[user?.status as UserStatus || 'offline']}]`)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
          {user?.display_name || user?.username}
        </p>
        {member.nickname && user?.username !== member.nickname && (
          <p className="text-xs text-[var(--text-muted)] truncate">@{member.nickname}</p>
        )}
      </div>
      {member.roles && member.roles.length > 0 && (
        <span className="px-1.5 py-0.5 text-xs bg-[var(--bg-elevated)] text-[var(--text-muted)] rounded">
          {member.roles.length} role{member.roles.length > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}

function MentionsTab() {
  return (
    <div className="p-6 text-center text-[var(--text-muted)]">
      <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p className="text-sm">No mentions yet</p>
      <p className="text-xs mt-1">When someone mentions you, it'll appear here</p>
    </div>
  );
}

function FilesTab() {
  return (
    <div className="p-6 text-center text-[var(--text-muted)]">
      <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p className="text-sm">No files shared</p>
      <p className="text-xs mt-1">Files shared in this channel will appear here</p>
    </div>
  );
}

function ChannelSettingsTab({ channel }: { channel: any }) {
  return (
    <div className="p-4 space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Channel Info</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>Name</span>
            <span className="font-medium text-[var(--text-primary)]">#{channel.name}</span>
          </div>
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>Type</span>
            <span className="font-medium text-[var(--text-primary)]">
              {channel.type === 0 ? 'Text' : channel.type === 2 ? 'Voice' : channel.type === 5 ? 'Announcement' : 'Category'}
            </span>
          </div>
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>ID</span>
            <span className="font-mono text-[var(--text-muted)]">{channel.id.slice(0, 8)}...</span>
          </div>
        </div>
      </div>

      {channel.topic && (
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Topic</h3>
          <p className="text-sm text-[var(--text-secondary)]">{channel.topic}</p>
        </div>
      )}

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Permissions</h3>
        <p className="text-sm text-[var(--text-muted)]">Role-based permissions management coming soon</p>
      </div>
    </div>
  );
}

import { FileText } from 'lucide-react';