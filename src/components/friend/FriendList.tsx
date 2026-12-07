'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, UserPlus, MessageSquare, MoreVertical, X, Check, Loader2 } from 'lucide-react';
import { useFriendStore, useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { ContextMenu, ContextMenuTrigger, ContextMenuItem, ContextMenuSeparator } from '@/components/ui/ContextMenu';
import { AddFriendModal } from '@/components/friend/AddFriendModal';
import { FriendRequestsModal } from '@/components/friend/FriendRequestsModal';
import { getFriends, getPendingFriendRequests, getSentFriendRequests, createDMWithFriend, removeFriend } from '@/lib/supabase';
import type { FriendWithProfile, PendingFriendRequest, SentFriendRequest } from '@/types';

export function FriendList() {
  const {
    friends,
    setFriends,
    addFriend,
    removeFriend: removeFriendFromStore,
    pendingRequests,
    setPendingRequests,
    sentRequests,
    setSentRequests,
    loading,
    setLoading,
  } = useFriendStore();

  const { setActiveModal, setContextMenu } = useUIStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddOptions, setShowAddOptions] = useState(false);
  const [hoveredFriend, setHoveredFriend] = useState<string | null>(null);

  // Load friends on mount
  useEffect(() => {
    loadFriends();
    loadPendingRequests();
    loadSentRequests();
  }, []);

  const loadFriends = async () => {
    setLoading(true);
    try {
      const { data, error } = await getFriends();
      if (error) throw error;
      if (data) setFriends(data as unknown as FriendWithProfile[]);
    } catch (err) {
      console.error('Failed to load friends:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingRequests = async () => {
    try {
      const { data, error } = await getPendingFriendRequests();
      if (error) throw error;
      if (data) setPendingRequests(data as unknown as PendingFriendRequest[]);
    } catch (err) {
      console.error('Failed to load pending requests:', err);
    }
  };

  const loadSentRequests = async () => {
    try {
      const { data, error } = await getSentFriendRequests();
      if (error) throw error;
      if (data) setSentRequests(data as unknown as SentFriendRequest[]);
    } catch (err) {
      console.error('Failed to load sent requests:', err);
    }
  };

  const handleAddFriend = () => {
    setActiveModal('add-friend');
  };

  const handleFriendRequests = () => {
    setActiveModal('friend-requests');
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleCreateDM = async (friendId: string) => {
    try {
      const { data, error } = await createDMWithFriend(friendId);
      if (error) throw error;
      if (data) {
        // Navigate to DM channel
        window.location.href = `/dm/${data}`;
      }
    } catch (err) {
      console.error('Failed to create DM:', err);
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!confirm('Are you sure you want to remove this friend?')) return;

    try {
      const { error } = await removeFriend(friendId);
      if (error) throw error;
      removeFriendFromStore(friendId);
    } catch (err) {
      console.error('Failed to remove friend:', err);
    }
  };

  const filteredFriends = friends.filter(friend =>
    friend.friend?.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friend.friend?.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full p-2">
      {/* Header with Add Friend button */}
      <div className="flex items-center justify-between h-10 px-1">
        <div className="flex items-center gap-1">
          <Tooltip content="Add Friend" position="top">
            <button
              className={cn(
                'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200',
                'hover:bg-[var(--accent-primary-dim)] hover:text-[var(--accent-primary)]',
                'text-[var(--text-muted)]',
                'data-[tauri-drag-region]:-webkit-app-region-drag'
              )}
              onClick={handleAddFriend}
              aria-label="Add a friend"
            >
              <UserPlus className="w-5 h-5" />
            </button>
          </Tooltip>
          <Tooltip content="Friend Requests" position="top">
            <button
              className={cn(
                'flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 relative',
                'hover:bg-[var(--accent-primary-dim)] hover:text-[var(--accent-primary)]',
                'text-[var(--text-muted)]',
                'data-[tauri-drag-region]:-webkit-app-region-drag'
              )}
              onClick={handleFriendRequests}
              aria-label="Friend requests"
            >
              <MessageSquare className="w-5 h-5" />
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[var(--danger)] text-[var(--text-inverse)] text-xs font-medium rounded-full flex items-center justify-center">
                  {pendingRequests.length > 9 ? '9+' : pendingRequests.length}
                </span>
              )}
            </button>
          </Tooltip>
        </div>

        {/* Search */}
        <div className="flex-1 max-w-xs mx-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Search friends..."
              className="w-full pl-9 pr-3 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors text-sm"
            />
          </div>
        </div>
      </div>

      {/* Friends List */}
      <div className="flex-1 overflow-y-auto space-y-1 pb-4" role="list" aria-label="Friends">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
          </div>
        ) : filteredFriends.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-32 text-[var(--text-muted)] p-4"
          >
            <UserPlus className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-center text-sm">No friends yet</p>
            <button
              onClick={handleAddFriend}
              className="mt-2 text-[var(--accent-primary)] hover:underline text-sm font-medium"
            >
              Add your first friend
            </button>
          </motion.div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredFriends.map((friend, index) => (
              <motion.div
                key={friend.friend_id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.03 }}
              >
                <FriendItem
                  friend={friend}
                  hovered={hoveredFriend === friend.friend_id}
                  onHover={(isHovered) => setHoveredFriend(isHovered ? friend.friend_id : null)}
                  onCreateDM={() => handleCreateDM(friend.friend_id)}
                  onRemove={() => handleRemoveFriend(friend.friend_id)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Pending Requests Indicator */}
      {pendingRequests.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-2">
          <button
            onClick={handleFriendRequests}
            className="w-full flex items-center gap-2 px-3 py-2 bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] rounded-lg text-sm font-medium hover:bg-[var(--accent-primary)]/20 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{pendingRequests.length} pending request{pendingRequests.length !== 1 ? 's' : ''}</span>
          </button>
        </div>
      )}

      <AddFriendModal onSuccess={loadFriends} />
      <FriendRequestsModal onSuccess={loadPendingRequests} />
    </div>
  );
}

// Friend Item Component
interface FriendItemProps {
  friend: FriendWithProfile;
  hovered: boolean;
  onHover: (hovered: boolean) => void;
  onCreateDM: () => void;
  onRemove: () => void;
}

function FriendItem({ friend, hovered, onHover, onCreateDM, onRemove }: FriendItemProps) {
  const user = friend.friend;
  const statusColor = user?.status === 'online' ? 'var(--status-online)' :
    user?.status === 'idle' ? 'var(--status-idle)' :
    user?.status === 'dnd' ? 'var(--status-dnd)' :
    'var(--status-offline)';

  return (
    <ContextMenuTrigger>
      <div
        className={cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200',
          'hover:bg-[var(--bg-hover)]',
          'data-[tauri-drag-region]:-webkit-app-region-drag'
        )}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
      >
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--bg-elevated)] flex items-center justify-center">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg font-medium text-[var(--accent-primary)]">
                {user?.username?.charAt(0).toUpperCase() || '?'}
              </span>
            )}
          </div>
          <div
            className={cn(
              'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[var(--bg-base)]',
              statusColor
            )}
          />
        </div>

        <div className="flex-1 min-w-0 text-left">
          <p className="font-medium text-sm text-[var(--text-primary)] truncate">
            {user?.display_name || user?.username}
          </p>
          <p className="text-xs text-[var(--text-muted)] truncate">@{user?.username}</p>
        </div>

        <div className="flex items-center gap-1 opacity-0 transition-opacity duration-200" style={{ opacity: hovered ? 1 : 0 }}>
          <Tooltip content="Message" position="right">
            <button
              onClick={(e) => { e.stopPropagation(); onCreateDM(); }}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
              aria-label="Message"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="More options" position="right">
            <button
              className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              aria-label="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </div>

      <ContextMenu>
        <ContextMenuItem onClick={onCreateDM}>
          <MessageSquare className="w-4 h-4 mr-2" />
          Message
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          onClick={onRemove}
          className="text-[var(--danger)]"
        >
          <X className="w-4 h-4 mr-2" />
          Remove Friend
        </ContextMenuItem>
      </ContextMenu>
    </ContextMenuTrigger>
  );
}