'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Image, Plus, Check } from 'lucide-react';
import { useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';

interface CreateServerModalProps {
  onSuccess: (server: any) => void;
}

export function CreateServerModal({ onSuccess }: CreateServerModalProps) {
  const { activeModal, setActiveModal } = useUIStore();
  const [name, setName] = useState<string>('');
  const [icon, setIcon] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (activeModal === 'create-server') {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeModal]);

  const handleClose = () => {
    setActiveModal(null);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setIcon(null);
    setIconPreview(null);
    setErrors({});
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors['name'] = 'Server name is required';
    if (name.trim().length < 2) newErrors['name'] = 'Server name must be at least 2 characters';
    if (name.trim().length > 100) newErrors['name'] = 'Server name must be less than 100 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const newServer = {
      id: crypto.randomUUID(),
      name: name.trim(),
      icon_url: iconPreview,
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

  const handleIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setErrors({ icon: 'Icon must be less than 8MB' });
        return;
      }
      if (!file.type.startsWith('image/')) {
        setErrors({ icon: 'File must be an image' });
        return;
      }
      setIcon(file);
      setIconPreview(URL.createObjectURL(file));
      setErrors((prev) => { delete prev['icon']; return prev; });
    }
  };

  const removeIcon = () => {
    setIcon(null);
    setIconPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (activeModal !== 'create-server') return null;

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
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Create a Server</h2>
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
                <span className="text-sm font-medium text-[var(--text-primary)]">Server Name</span>
                <span className="text-xs text-[var(--text-muted)]">{name.length}/100</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((prev) => { delete prev['name']; return prev; }); }}
                placeholder="My Server"
                className={cn(
                  'w-full px-4 py-2.5 bg-[var(--bg-elevated)] border rounded-lg text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none transition-colors',
                  errors['name'] && 'border-[var(--danger)]',
                  !errors['name'] && 'border-[var(--border-default)]'
                )}
                maxLength={100}
                autoFocus
              />
              {errors['name'] && (
                <p className="mt-1 text-sm text-[var(--danger)]">{errors['name']}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">Server Icon (Optional)</label>
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                  {iconPreview ? (
                    <img src={iconPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <Image className="w-8 h-8" />
                    </div>
                  )}
                  {iconPreview && (
                    <button
                      type="button"
                      className="absolute top-1 right-1 p-1 bg-[var(--danger)]/90 text-[var(--text-inverse)] rounded-full hover:bg-[var(--danger)] transition-colors"
                      onClick={removeIcon}
                      aria-label="Remove icon"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleIconChange}
                    className="sr-only"
                    id="server-icon-upload"
                  />
                  <label
                    htmlFor="server-icon-upload"
                    className="px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2 inline" />
                    Upload Icon
                  </label>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">PNG, JPG, GIF up to 8MB</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <Tooltip content="Create a server for you and your friends" position="top">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-[var(--accent-primary)] text-[var(--bg-deep)] font-medium rounded-lg hover:bg-[var(--accent-secondary)] transition-colors flex items-center justify-center gap-2"
                  disabled={!name.trim()}
                >
                  <Check className="w-4 h-4" />
                  Create Server
                </button>
              </Tooltip>
              <Tooltip content="Create a server from a template" position="top">
                <button
                  type="button"
                  className="px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] font-medium rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                  onClick={() => { /* Open templates */ }}
                >
                  Template
                </button>
              </Tooltip>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}