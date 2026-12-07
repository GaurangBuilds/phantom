'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, Smile, Gift, Mic, Send, MoreVertical, X, Paperclip as PaperclipIcon } from 'lucide-react';
import { useMessageStore, useUIStore, useAuthStore } from '@/store';
import { cn } from '@/utils/cn';
import type { Message } from '@/types';
import { Tooltip } from '@/components/ui/Tooltip';
import { EmojiPicker } from '@/components/emoji/EmojiPicker';
import { FileUpload } from '@/components/message/FileUpload';

interface MessageInputProps {
  channelId: string | null;
  dmChannelId: string | null;
  onSend: (content: string) => void;
}

export function MessageInput({ channelId, dmChannelId, onSend }: MessageInputProps) {
  const { user } = useAuthStore();
  const { addOptimisticMessage, confirmOptimisticMessage, removeOptimisticMessage } = useMessageStore();
  const { setEmojiPickerOpen, emojiPickerOpen, emojiPickerPosition } = useUIStore();
  const [content, setContent] = useState('');
  const [showAttachments, setShowAttachments] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && attachments.length === 0) return;
    if (!user) return;

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const message: Message = {
      id: tempId,
      channel_id: channelId || dmChannelId || '',
      author_id: user.id,
      content: content.trim(),
      type: 0,
      reference_id: null,
      edited_at: null,
      created_at: new Date().toISOString(),
      author: user,
      attachments: attachments.map((file) => ({
        id: `temp-${file.name}`,
        message_id: tempId,
        filename: file.name,
        url: URL.createObjectURL(file),
        size: file.size,
        content_type: file.type,
        width: null,
        height: null,
        created_at: new Date().toISOString(),
      })),
    };

    addOptimisticMessage(message);
    setContent('');
    setAttachments([]);
    textareaRef.current?.focus();

    // Simulate API call
    setTimeout(() => {
      const realMessage = { ...message, id: `real-${Date.now()}` };
      confirmOptimisticMessage(tempId, realMessage);
    }, 100);
  }, [content, attachments, channelId, dmChannelId, user, addOptimisticMessage, confirmOptimisticMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const files: File[] = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      setAttachments((prev) => [...prev, ...files]);
      setShowAttachments(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    inputRef.current?.classList.add('drag-over');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    inputRef.current?.classList.remove('drag-over');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    inputRef.current?.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      setAttachments((prev) => [...prev, ...files]);
      setShowAttachments(true);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCompositionStart = () => setIsComposing(true);
  const handleCompositionEnd = (e: React.CompositionEvent) => {
    setIsComposing(false);
    if (e.data) {
      setContent((prev) => prev + e.data);
    }
  };

  const toggleEmojiPicker = () => {
    const rect = inputRef.current?.getBoundingClientRect();
    if (rect) {
      setEmojiPickerOpen(!emojiPickerOpen, { x: rect.left, y: rect.top - 300 });
    }
  };

  const insertEmoji = (emoji: string) => {
    setContent((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div
        ref={inputRef}
        className={cn(
          'flex items-end gap-2 p-3 bg-[var(--bg-base)] border-t border-[var(--border-subtle)]',
          'transition-colors duration-150',
          showAttachments && 'pb-20',
          'drag-over:border-[var(--accent-primary)] drag-over:bg-[var(--accent-primary-dim)]'
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex-1 flex items-end gap-2 relative">
          <Tooltip content="Attach Files" position="top">
            <button
              type="button"
              className={cn(
                'p-2 rounded-lg flex-shrink-0 transition-colors',
                'hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
              onClick={() => { /* File input handled by FileUpload */ }}
              aria-label="Attach files"
            >
              <PaperclipIcon className="w-5 h-5" />
            </button>
          </Tooltip>

          <Tooltip content="Gift Nitro" position="top">
            <button
              type="button"
              className={cn(
                'p-2 rounded-lg flex-shrink-0 transition-colors',
                'hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
              aria-label="Gift Nitro"
            >
              <Gift className="w-5 h-5" />
            </button>
          </Tooltip>

          <div className="flex-1 relative">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                onCompositionStart={handleCompositionStart}
                onCompositionEnd={handleCompositionEnd}
                onPaste={handlePaste}
                placeholder={dmChannelId ? `Message @${user?.username}` : `#${channelId ? 'channel' : 'channel'}`}
                className={cn(
                  'w-full min-h-[44px] max-h-[150px] px-4 py-2.5 pr-12',
                  'bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl',
                  'text-[var(--text-primary)] placeholder-[var(--text-muted)]',
                  'resize-none outline-none transition-all duration-150',
                  'focus:border-[var(--border-focus)] focus:ring-2 focus:ring-[var(--accent-primary-dim)]',
                  'scrollbar-hide'
                )}
                style={{ height: 'auto' }}
                rows={1}
                aria-label="Message input"
                data-slate-editor="true"
              />
              <AnimatePresence>
                {content.trim() && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute right-3 bottom-3 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors"
                    onClick={() => setContent('')}
                    aria-label="Clear input"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {showAttachments && attachments.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="absolute bottom-100 left-0 right-0 mb-2"
                >
                  <FileUpload attachments={attachments} onRemove={removeAttachment} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Tooltip content="Emoji Picker" position="top">
            <button
              type="button"
              className={cn(
                'p-2 rounded-lg flex-shrink-0 transition-colors',
                'hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
              onClick={toggleEmojiPicker}
              aria-label="Open emoji picker"
            >
              <Smile className="w-5 h-5" />
            </button>
          </Tooltip>

          <Tooltip content="Send Message (Enter)" position="top">
            <button
              type="submit"
              disabled={!content.trim() && attachments.length === 0}
              className={cn(
                'p-2.5 rounded-xl flex-shrink-0 transition-all duration-150',
                'flex items-center justify-center',
                content.trim() || attachments.length > 0
                  ? 'bg-[var(--accent-primary)] text-[var(--bg-deep)] hover:bg-[var(--accent-secondary)] hover:scale-105'
                  : 'bg-[var(--bg-hover)] text-[var(--text-muted)] cursor-not-allowed'
              )}
              aria-label="Send message"
            >
              <Send className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>

        <AnimatePresence>
          {emojiPickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute bottom-full left-0 mb-2 z-50"
              style={{ left: emojiPickerPosition?.x, bottom: '100%' }}
            >
              <EmojiPicker onEmojiSelect={insertEmoji} onClose={() => setEmojiPickerOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}