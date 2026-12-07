'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, UserPlus, Check, Loader2, AlertCircle } from 'lucide-react';
import { useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { searchUsers, sendFriendRequest, getUserProfile } from '@/lib/supabase';
import type { User } from '@/types';

interface AddFriendModalProps {
  onSuccess: () => void;
}

export function AddFriendModal({ onSuccess }: AddFriendModalProps) {
  const { activeModal, setActiveModal } = useUIStore();
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showResults, setShowResults] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (activeModal === 'add-friend') {
      document.body.style.overflow = 'hidden';
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeModal]);

  // Debounced search
  useEffect(() => {
    if (!username.trim() || username.length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data, error } = await searchUsers(username.trim());
        if (error) throw error;
        if (data) {
          // Filter out current user
          const supabase = (await import('@/lib/supabase')).supabase;
          const { data: { user: currentUser } } = await supabase.auth.getUser();
          const currentUserId = currentUser?.id;
          const filtered = data.filter(user => user.id !== currentUserId);
          setSearchResults(filtered as User[]);
          setShowResults(filtered.length > 0);
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [username]);

  const handleClose = () => {
    setActiveModal(null);
    resetForm();
  };

  const resetForm = () => {
    setUsername('');
    setMessage('');
    setErrors({});
    setSearchResults([]);
    setSelectedUser(null);
    setShowResults(false);
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUsername(value);
    if (errors['username']) {
      setErrors(prev => { delete prev['username']; return prev; });
    }
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
  };

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setUsername(user.username);
    setSearchResults([]);
    setShowResults(false);
    setErrors({});
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!username.trim()) {
      newErrors['username'] = 'Username is required';
    } else if (username.trim().length < 2) {
      newErrors['username'] = 'Username must be at least 2 characters';
    } else if (username.trim().length > 32) {
      newErrors['username'] = 'Username must be less than 32 characters';
    } else if (!/^[a-zA-Z0-9._-]+$/.test(username.trim())) {
      newErrors['username'] = 'Username can only contain letters, numbers, dots, underscores, and hyphens';
    }

    if (message.length > 200) {
      newErrors['message'] = 'Message must be less than 200 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const targetUsername = selectedUser?.username || username.trim();
      const { error } = await sendFriendRequest(targetUsername, message.trim() || undefined);
      if (error) throw error;

      onSuccess();
      handleClose();
    } catch (err: any) {
      if (err.message.includes('not found')) {
        setErrors({ username: 'User not found' });
      } else if (err.message.includes('already')) {
        setErrors({ username: 'Friend request already sent or already friends' });
      } else if (err.message.includes('yourself')) {
        setErrors({ username: 'Cannot add yourself as a friend' });
      } else {
        setErrors({ username: err.message || 'Failed to send friend request' });
      }
    } finally {
      setLoading(false);
    }
  };

  if (activeModal !== 'add-friend') return null;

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
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Add Friend</h2>
            <button
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              onClick={handleClose}
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">
                Username or Tag
              </label>
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={username}
                    onChange={handleUsernameChange}
                    placeholder="Enter username (e.g., username#1234)"
                    className={cn(
                      'w-full pl-9 pr-10 py-2.5 bg-[var(--bg-elevated)] border rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors',
                      errors['username'] ? 'border-[var(--danger)]' : 'border-[var(--border-default)]'
                    )}
                    maxLength={32}
                    autoComplete="off"
                    autoFocus
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                  )}
                </div>
                {errors['username'] && (
                  <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-[var(--danger)]/10 border border-[var(--danger)]/20 rounded-lg text-[var(--danger)] text-xs animate-in slide-in-from-bottom-2">
                    <div className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{errors['username']}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Search Results */}
            <AnimatePresence>
              {showResults && searchResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg shadow-lg max-h-60 overflow-y-auto z-50"
                >
                  {searchResults.map((user, index) => (
                    <motion.button
                      key={user.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                      onClick={() => handleSelectUser(user)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 text-left',
                        'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]',
                        'transition-colors',
                        selectedUser?.id === user.id && 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                      )}
                    >
                      <div className="relative flex-shrink-0">
                        <div className="w-8 h-8 rounded-xl overflow-hidden bg-[var(--bg-base)] flex items-center justify-center">
                          {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-base font-medium text-[var(--accent-primary)]">
                              {user.username?.charAt(0).toUpperCase() || '?'}
                            </span>
                          )}
                        </div>
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-base)] var(--status-online)" />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <p className="font-medium text-sm truncate">{user.display_name || user.username}</p>
                        <p className="text-xs text-[var(--text-muted)] truncate">@{user.username}</p>
                      </div>
                      {selectedUser?.id === user.id && (
                        <Check className="w-4 h-4 text-[var(--accent-primary)] flex-shrink-0" />
                      )}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Enter a username to search and add as friend</p>

            {/* Optional Message */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">
                Message (Optional)
              </label>
              <textarea
                value={message}
                onChange={handleMessageChange}
                placeholder="Hi! I'd like to add you as a friend..."
                className={cn(
                  'w-full px-4 py-2.5 bg-[var(--bg-elevated)] border rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors resize-none',
                  errors['message'] ? 'border-[var(--danger)]' : 'border-[var(--border-default)]'
                )}
                maxLength={200}
                rows={3}
              />
              <div className="flex justify-between mt-1">
                {errors['message'] && (
                  <p className="text-sm text-[var(--danger)]">{errors['message']}</p>
                )}
                <span className={cn(
                  'text-xs',
                  message.length > 180 ? 'text-[var(--warning)]' : 'text-[var(--text-muted)]'
                )}>
                  {message.length}/200
                </span>
              </div>
            </div>

            {/* Submit */}
            <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                className="px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] font-medium rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                onClick={handleClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={cn(
                  'flex-1 px-4 py-2.5 font-medium rounded-lg transition-colors flex items-center justify-center gap-2',
                  loading || !username.trim()
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed'
                    : 'bg-[var(--accent-primary)] text-[var(--bg-deep)] hover:bg-[var(--accent-secondary)]'
                )}
                disabled={loading || !username.trim()}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{loading ? 'Sending...' : 'Send Request'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}