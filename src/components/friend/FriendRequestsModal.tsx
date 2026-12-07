'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, X as XIcon, Loader2, MessageSquare, UserPlus, Clock } from 'lucide-react';
import { useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { acceptFriendRequest, declineFriendRequest, cancelFriendRequest, createDMWithFriend } from '@/lib/supabase';
import type { PendingFriendRequest, SentFriendRequest } from '@/types';

interface FriendRequestsModalProps {
  onSuccess: () => void;
}

export function FriendRequestsModal({ onSuccess }: FriendRequestsModalProps) {
  const { activeModal, setActiveModal, setContextMenu } = useUIStore();
  const [pendingRequests, setPendingRequests] = useState<PendingFriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<SentFriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'received' | 'sent'>('received');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (activeModal === 'friend-requests') {
      document.body.style.overflow = 'hidden';
      loadRequests();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeModal]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const [pendingRes, sentRes] = await Promise.all([
        (await import('@/lib/supabase')).getPendingFriendRequests(),
        (await import('@/lib/supabase')).getSentFriendRequests(),
      ]);

      if (pendingRes.data) setPendingRequests(pendingRes.data as unknown as PendingFriendRequest[]);
      if (sentRes.data) setSentRequests(sentRes.data as unknown as SentFriendRequest[]);
    } catch (err) {
      console.error('Failed to load friend requests:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setActiveModal(null);
  };

  const handleAccept = async (requestId: string) => {
    try {
      const { error } = await acceptFriendRequest(requestId);
      if (error) throw error;
      onSuccess();
      loadRequests();
    } catch (err) {
      console.error('Failed to accept friend request:', err);
    }
  };

  const handleDecline = async (requestId: string) => {
    try {
      const { error } = await declineFriendRequest(requestId);
      if (error) throw error;
      onSuccess();
      loadRequests();
    } catch (err) {
      console.error('Failed to decline friend request:', err);
    }
  };

  const handleCancel = async (requestId: string) => {
    try {
      const { error } = await cancelFriendRequest(requestId);
      if (error) throw error;
      loadRequests();
    } catch (err) {
      console.error('Failed to cancel friend request:', err);
    }
  };

  if (activeModal !== 'friend-requests') return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />

        <motion.div
          ref={modalRef}
          className="w-full max-w-md bg-[var(--bg-base)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Friend Requests</h2>
            <button
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              onClick={handleClose}
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-[var(--border-subtle)]">
            <button
              onClick={() => setActiveTab('received')}
              className={cn(
                'flex-1 py-3 px-4 text-sm font-medium transition-colors relative',
                activeTab === 'received'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              Received
              {pendingRequests.length > 0 && (
                <span className={cn(
                  'ml-2 px-2 py-0.5 text-xs rounded-full',
                  activeTab === 'received'
                    ? 'bg-[var(--accent-primary)] text-[var(--bg-deep)]'
                    : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                )}>
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('sent')}
              className={cn(
                'flex-1 py-3 px-4 text-sm font-medium transition-colors relative',
                activeTab === 'sent'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              Sent
              {sentRequests.length > 0 && (
                <span className={cn(
                  'ml-2 px-2 py-0.5 text-xs rounded-full',
                  activeTab === 'sent'
                    ? 'bg-[var(--accent-primary)] text-[var(--bg-deep)]'
                    : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                )}>
                  {sentRequests.length}
                </span>
              )}
            </button>
            <div className={cn(
              'absolute bottom-0 left-0 h-0.5 rounded transition-all duration-200',
              activeTab === 'received'
                ? 'w-1/2 left-0 bg-[var(--accent-primary)]'
                : 'w-1/2 left-1/2 bg-[var(--accent-primary)]'
            )} />
          </div>

          {/* Content */}
          <div className="p-4 max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
              </div>
            ) : activeTab === 'received' ? (
              <PendingRequestsList
                requests={pendingRequests}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ) : (
              <SentRequestsList
                requests={sentRequests}
                onCancel={handleCancel}
              />
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function PendingRequestsList({
  requests,
  onAccept,
  onDecline,
}: {
  requests: PendingFriendRequest[];
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}) {
  if (requests.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center h-32 text-[var(--text-muted)] p-4"
      >
        <MessageSquare className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-center text-sm">No pending friend requests</p>
        <p className="text-xs text-center">When someone adds you, it'll appear here</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request, index) => (
        <motion.div
          key={request.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          className="flex items-center gap-3 p-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl"
        >
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--bg-base)] flex items-center justify-center">
              {request.sender_avatar_url ? (
                <img src={request.sender_avatar_url} alt={request.sender_username} className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg font-medium text-[var(--accent-primary)]">
                  {request.sender_username?.charAt(0).toUpperCase() || '?'}
                </span>
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[var(--bg-base)] var(--status-online)" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-[var(--text-primary)] truncate">
              {request.sender_display_name || request.sender_username}
            </p>
            <p className="text-xs text-[var(--text-muted)] truncate">@{request.sender_username}</p>
            {request.message && (
              <p className="text-xs text-[var(--text-muted)] mt-1 italic truncate">
                "{request.message}"
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAccept(request.id)}
              className="px-3 py-1.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] text-sm font-medium rounded-lg hover:bg-[var(--accent-secondary)] transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              Accept
            </button>
            <button
              onClick={() => onDecline(request.id)}
              className="px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm font-medium rounded-lg hover:bg-[var(--bg-hover)] transition-colors flex items-center gap-1.5"
            >
              <XIcon className="w-3.5 h-3.5" />
              Decline
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function SentRequestsList({
  requests,
  onCancel,
}: {
  requests: SentFriendRequest[];
  onCancel: (id: string) => void;
}) {
  if (requests.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center h-32 text-[var(--text-muted)] p-4"
      >
        <UserPlus className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-center text-sm">No sent friend requests</p>
        <p className="text-xs text-center">Your pending requests will appear here</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request, index) => (
        <motion.div
          key={request.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          className="flex items-center gap-3 p-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl"
        >
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--bg-base)] flex items-center justify-center">
              {request.receiver_avatar_url ? (
                <img src={request.receiver_avatar_url} alt={request.receiver_username} className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg font-medium text-[var(--accent-primary)]">
                  {request.receiver_username?.charAt(0).toUpperCase() || '?'}
                </span>
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[var(--bg-base)] var(--status-online)" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-[var(--text-primary)] truncate">
              {request.receiver_display_name || request.receiver_username}
            </p>
            <p className="text-xs text-[var(--text-muted)] truncate">@{request.receiver_username}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={cn(
                'px-2 py-0.5 text-xs rounded-full',
                request.status === 'pending' && 'bg-[var(--warning)]/20 text-[var(--warning)]',
                request.status === 'accepted' && 'bg-[var(--status-online)]/20 text-[var(--status-online)]',
                request.status === 'declined' && 'bg-[var(--danger)]/20 text-[var(--danger)]',
                request.status === 'blocked' && 'bg-[var(--text-muted)]/20 text-[var(--text-muted)]',
              )}>
                {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
              </span>
              <Clock className="w-3 h-3 text-[var(--text-muted)]" />
              <span className="text-xs text-[var(--text-muted)]">
                {new Date(request.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>

          {request.status === 'pending' && (
            <button
              onClick={() => onCancel(request.id)}
              className="px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--border-default)] text-[var(--text-muted)] text-sm font-medium rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--danger)] hover:border-[var(--danger)] transition-colors flex items-center gap-1.5"
            >
              <XIcon className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </motion.div>
      ))}
    </div>
  );
}

import { useRef } from 'react';