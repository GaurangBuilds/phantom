'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, Moon, HelpCircle, UserX, Circle, CircleDot } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { UserStatus } from '@/types';

interface StatusPickerProps {
  currentStatus: UserStatus;
  onSelect: (status: UserStatus) => void;
  onClose: () => void;
}

const statusOptions: { id: UserStatus; label: string; icon: React.ElementType; color: string; description: string }[] = [
  { id: 'online', label: 'Online', icon: Wifi, color: 'var(--status-online)', description: 'Available to chat' },
  { id: 'idle', label: 'Idle', icon: Moon, color: 'var(--status-idle)', description: 'Away from keyboard' },
  { id: 'dnd', label: 'Do Not Disturb', icon: HelpCircle, color: 'var(--status-dnd)', description: 'Don\'t notify me' },
  { id: 'invisible', label: 'Invisible', icon: UserX, color: 'var(--status-offline)', description: 'Appear offline' },
];

export function StatusPicker({ currentStatus, onSelect, onClose }: StatusPickerProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        className="absolute bottom-full right-0 mb-2 w-56 bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl shadow-2xl overflow-hidden z-50"
        role="menu"
      >
        <div className="p-2">
          {statusOptions.map((status) => (
            <motion.button
              key={status.id}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg',
                'transition-colors duration-100',
                currentStatus === status.id
                  ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
              )}
              onClick={() => onSelect(status.id)}
              role="menuitem"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: statusOptions.indexOf(status) * 0.03 }}
            >
              <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', `bg-[${status.color}]/20`)}>
                <status.icon className={cn('w-4 h-4', `text-[${status.color}]`)} />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">{status.label}</p>
                <p className="text-xs text-[var(--text-muted)]">{status.description}</p>
              </div>
              {currentStatus === status.id && (
                <CircleDot className={cn('w-4 h-4', `text-[${status.color}]`)} />
              )}
            </motion.button>
          ))}

          <div className="h-px bg-[var(--border-subtle)] my-2" />

          <motion.button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            onClick={() => { /* Custom status */ onClose(); }}
            role="menuitem"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center flex-shrink-0">
              <Circle className="w-4 h-4 text-[var(--text-muted)]" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-sm">Set a custom status</p>
              <p className="text-xs text-[var(--text-muted)]">Add an emoji and message</p>
            </div>
          </motion.button>

          <motion.button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors"
            onClick={() => { onSelect('offline'); onClose(); }}
            role="menuitem"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.18 }}
          >
            <div className="w-8 h-8 rounded-full bg-[var(--danger)]/20 flex items-center justify-center flex-shrink-0">
              <LogOut className="w-4 h-4 text-[var(--danger)]" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-sm">Log Out</p>
              <p className="text-xs text-[var(--text-muted)]">Sign out of your account</p>
            </div>
          </motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

import { LogOut } from 'lucide-react';