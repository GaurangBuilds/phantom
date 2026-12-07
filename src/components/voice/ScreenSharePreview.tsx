'use client';

import { motion } from 'framer-motion';
import { X, Maximize2, Monitor } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ScreenSharePreviewProps {
  stream: MediaStream | null;
  onStop: () => void;
}

export function ScreenSharePreview({ stream, onStop }: ScreenSharePreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed bottom-16 left-4 right-4 z-50 max-w-md mx-auto"
    >
      <div className="bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl overflow-hidden shadow-lg">
        <div className="flex items-center justify-between p-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="font-medium text-[var(--text-primary)]">Screen Share Preview</span>
          </div>
          <button
            className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors"
            onClick={onStop}
            aria-label="Stop screen share"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative aspect-video bg-black">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-contain"
          />
        </div>
        <div className="p-3 flex items-center justify-between border-t border-[var(--border-subtle)]">
          <span className="text-sm text-[var(--text-muted)]">Sharing your screen</span>
          <button className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

import { useRef, useEffect } from 'react';