'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, Check, AlertCircle } from 'lucide-react';
import { useUIStore } from '@/store';
import { cn } from '@/utils/cn';

interface JoinServerModalProps {
  onSuccess: (server: any) => void;
}

export function JoinServerModal({ onSuccess }: JoinServerModalProps) {
  const { activeModal, setActiveModal } = useUIStore();
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [serverInfo, setServerInfo] = useState<{ name: string; icon: string | null; members: number } | null>(null);

  const handleClose = () => {
    setActiveModal(null);
    resetForm();
  };

  const resetForm = () => {
    setInviteCode('');
    setError('');
    setServerInfo(null);
  };

  const validateInvite = async (code: string) => {
    setLoading(true);
    setError('');

    // Simulate API call to validate invite
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Mock validation - in real app, this would call Supabase
    if (code.length >= 6) {
      setServerInfo({
        name: 'Community Server',
        icon: null,
        members: 42,
      });
      setError('');
    } else {
      setError('Invalid invite code');
      setServerInfo(null);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim() || !serverInfo) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const newServer = {
      id: crypto.randomUUID(),
      name: serverInfo.name,
      icon_url: serverInfo.icon,
      banner_url: null,
      owner_id: 'current-user-id',
      description: '',
      max_members: 100,
      verification_level: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    onSuccess(newServer);
    handleClose();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setInviteCode(value);
    if (value.length >= 6) {
      validateInvite(value);
    } else {
      setServerInfo(null);
      setError('');
    }
  };

  if (activeModal !== 'join-server') return null;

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
          className="w-full max-w-md bg-[var(--bg-base)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Join a Server</h2>
            <button
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              onClick={handleClose}
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <p className="text-sm text-[var(--text-muted)]">
              Enter an invite code to join a server. Invite codes look like <code className="font-mono bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded">ABC123</code>.
            </p>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">Invite Code</label>
              <div className="relative">
                <input
                  type="text"
                  value={inviteCode}
                  onChange={handleInputChange}
                  placeholder="ABC123"
                  className={cn(
                    'w-full px-4 py-2.5 bg-[var(--bg-elevated)] border rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors text-uppercase tracking-widest',
                    error ? 'border-[var(--danger)]' : serverInfo ? 'border-[var(--success)]' : 'border-[var(--border-default)]'
                  )}
                  maxLength={10}
                  autoFocus
                  disabled={loading}
                />
                {loading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-5 h-5 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {serverInfo && !loading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--success)]">
                    <Check className="w-5 h-5" />
                  </div>
                )}
                {error && !loading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--danger)]">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                )}
              </div>
              {error && (
                <p className="mt-1 text-sm text-[var(--danger)]">{error}</p>
              )}
            </div>

            {serverInfo && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary-dim)] flex items-center justify-center flex-shrink-0">
                    {serverInfo.icon ? (
                      <img src={serverInfo.icon} alt={serverInfo.name} className="w-full h-full rounded-xl object-cover" />
                    ) : (
                      <Users className="w-6 h-6 text-[var(--accent-primary)]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--text-primary)] truncate">{serverInfo.name}</p>
                    <p className="text-sm text-[var(--text-muted)]">{serverInfo.members} member{serverInfo.members !== 1 ? 's' : ''}</p>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] font-medium rounded-lg hover:bg-[var(--accent-secondary)] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!serverInfo || loading}
              >
                <Check className="w-4 h-4" />
                Join Server
              </button>
              <button
                type="button"
                className="px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] font-medium rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}