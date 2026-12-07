'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Hash, Volume2, MessageSquare, Check, Globe, FolderPlus } from 'lucide-react';
import { useUIStore, useServerStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';

export function CreateChannelModal() {
  const { activeModal, setActiveModal } = useUIStore();
  const { currentServerId, channels } = useServerStore();
  const [name, setName] = useState<string>('');
  const [type, setType] = useState<'text' | 'voice' | 'announcement' | 'forum'>('text');
  const [topic, setTopic] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const serverChannels = currentServerId ? channels.get(currentServerId) || [] : [];
  const categories = serverChannels.filter((c) => c.type === 4);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClose = () => {
    setActiveModal(null);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setType('text');
    setTopic('');
    setErrors({});
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors['name'] = 'Channel name is required';
    if (!/^[a-z0-9-_]+$/.test(name.trim().toLowerCase())) {
      newErrors['name'] = 'Channel name can only contain lowercase letters, numbers, hyphens, and underscores';
    }
    if (name.trim().length > 100) newErrors['name'] = 'Channel name must be less than 100 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const newChannel = {
      id: crypto.randomUUID(),
      server_id: currentServerId,
      name: name.trim().toLowerCase(),
      type: type === 'text' ? 0 : type === 'voice' ? 2 : type === 'announcement' ? 5 : 15,
      topic: topic.trim() || null,
      position: serverChannels.length,
      parent_id: null,
      nsfw: false,
      bitrate: type === 'voice' ? 64000 : 0,
      user_limit: 0,
      created_at: new Date().toISOString(),
    };

    // In real app, this would call the API
    console.log('Create channel:', newChannel);
    handleClose();
  };

  if (activeModal !== 'create-channel') return null;

  const typeOptions = [
    { value: 'text', label: 'Text Channel', icon: Hash, description: 'For text messages, files, and images' },
    { value: 'voice', label: 'Voice Channel', icon: Volume2, description: 'For voice and video calls' },
    { value: 'announcement', label: 'Announcement Channel', icon: Globe, description: 'For important announcements' },
    { value: 'forum', label: 'Forum Channel', icon: MessageSquare, description: 'For threaded discussions' },
  ] as const;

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
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Create Channel</h2>
            <button
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              onClick={handleClose}
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <label className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">Channel Type</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {typeOptions.map((option) => (
                  <Tooltip key={option.value} content={option.description} position="top">
                    <button
                      type="button"
                      className={cn(
                        'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors',
                        type === option.value
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-dim)]'
                          : 'border-[var(--border-default)] hover:border-[var(--border-focus)]'
                      )}
                      onClick={() => setType(option.value as any)}
                    >
                      <option.icon className={cn('w-6 h-6', type === option.value ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]')} />
                      <span className="text-sm font-medium">{option.label}</span>
                    </button>
                  </Tooltip>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">Channel Name</span>
                <span className="text-xs text-[var(--text-muted)]">{name.length}/100</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">#</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '')); setErrors((prev) => { delete prev['name']; return prev; }); }}
                  placeholder="channel-name"
                  className={cn(
                    'w-full pl-8 pr-4 py-2.5 bg-[var(--bg-elevated)] border rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors',
                    errors['name'] ? 'border-[var(--danger)]' : 'border-[var(--border-default)]'
                  )}
                  maxLength={100}
                  autoFocus
                />
              </div>
              {errors['name'] && (
                <p className="mt-1 text-sm text-[var(--danger)]">{errors['name']}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">Topic (Optional)</label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What's this channel about?"
                className="w-full px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors resize-none"
                rows={3}
                maxLength={1024}
              />
              <p className="mt-1 text-xs text-[var(--text-muted)] right-align">{topic.length}/1024</p>
            </div>

            {categories.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">Category (Optional)</label>
                <select
                  className="w-full px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none transition-colors"
                >
                  <option value="">No Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] font-medium rounded-lg hover:bg-[var(--accent-secondary)] transition-colors flex items-center justify-center gap-2"
                disabled={!name.trim()}
              >
                <Check className="w-4 h-4" />
                Create Channel
              </button>
              <Tooltip content="Create a category instead" position="top">
                <button
                  type="button"
                  className="px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] font-medium rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                  onClick={() => { /* Open create category */ }}
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}