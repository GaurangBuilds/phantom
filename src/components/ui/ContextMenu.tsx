'use client';

import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { X, ChevronRight } from 'lucide-react';

interface ContextMenuContextType {
  open: (x: number, y: number, items: ContextMenuItem[]) => void;
  close: () => void;
  isOpen: boolean;
}

const ContextMenuContext = createContext<ContextMenuContextType | null>(null);

export function ContextMenuProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [items, setItems] = useState<ContextMenuItem[]>([]);

  const open = (x: number, y: number, newItems: ContextMenuItem[]) => {
    setPosition({ x, y });
    setItems(newItems);
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClick = () => close();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <ContextMenuContext.Provider value={{ open, close, isOpen }}>
      {children}
      {isOpen && items.length > 0 && createPortal(
        <ContextMenuRoot position={position} items={items} onClose={close} />,
        document.body
      )}
    </ContextMenuContext.Provider>
  );
}

export function useContextMenu() {
  const context = useContext(ContextMenuContext);
  if (!context) {
    throw new Error('useContextMenu must be used within a ContextMenuProvider');
  }
  return context;
}

interface ContextMenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  submenu?: ContextMenuItem[];
  separator?: boolean;
}

interface ContextMenuRootProps {
  position: { x: number; y: number };
  items: ContextMenuItem[];
  onClose: () => void;
}

function ContextMenuRoot({ position, items, onClose }: ContextMenuRootProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [submenu, setSubmenu] = useState<{ index: number; items: ContextMenuItem[] } | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let x = position.x;
      let y = position.y;

      if (x + rect.width > viewportWidth - 8) {
        x = viewportWidth - rect.width - 8;
      }
      if (y + rect.height > viewportHeight - 8) {
        y = viewportHeight - rect.height - 8;
      }

      menuRef.current.style.left = `${x}px`;
      menuRef.current.style.top = `${y}px`;
    }
  }, [position]);

  return (
    <motion.div
      ref={menuRef}
      className={cn(
        'fixed z-[var(--z-dropdown)] min-w-[180px] max-w-[280px]',
        'bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl',
        'shadow-lg overflow-hidden',
        'py-1'
      )}
      initial={{ opacity: 0, scale: 0.95, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -4 }}
      transition={{ duration: 0.1 }}
      role="menu"
    >
      {items.map((item, index) => (
        <ContextMenuItemComponent
          key={index}
          item={item}
          index={index}
          onClose={onClose}
          onSubmenu={setSubmenu}
        />
      ))}

      <AnimatePresence>
        {submenu && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="fixed z-[var(--z-dropdown)] min-w-[180px] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl shadow-lg py-1"
            style={{
              left: position.x + 200,
              top: position.y + submenu.index * 32,
            }}
          >
            {submenu.items.map((item, index) => (
              <ContextMenuItemComponent
                key={index}
                item={item}
                index={index}
                onClose={onClose}
                onSubmenu={setSubmenu}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ContextMenuItemComponent({
  item,
  index,
  onClose,
  onSubmenu,
}: {
  item: ContextMenuItem & { className?: string };
  index: number;
  onClose: () => void;
  onSubmenu: (submenu: { index: number; items: ContextMenuItem[] } | null) => void;
}) {
  const [hovered, setHovered] = useState(false);

  if (item.separator) {
    return <div className="h-px bg-[var(--border-subtle)] my-1 mx-2" role="separator" />;
  }

  const handleClick = () => {
    if (!item.disabled) {
      item.onClick();
      if (!item.submenu) onClose();
    }
  };

  const handleMouseEnter = () => {
    setHovered(true);
    if (item.submenu) {
      onSubmenu({ index, items: item.submenu });
    } else {
      onSubmenu(null);
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    if (!item.submenu) {
      onSubmenu(null);
    }
  };

  return (
    <button
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2 text-sm',
        'transition-colors duration-100',
        'hover:bg-[var(--bg-hover)]',
        item.disabled && 'opacity-50 cursor-not-allowed',
        item.danger && 'text-[var(--danger)] hover:text-[var(--danger)]',
        hovered && !item.disabled && 'bg-[var(--bg-hover)]',
        item.className
      )}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      disabled={item.disabled}
      role="menuitem"
      aria-disabled={item.disabled}
      aria-haspopup={!!item.submenu}
    >
      {item.icon && <span className="w-5 h-5 flex-shrink-0">{item.icon}</span>}
      <span className="flex-1 truncate">{item.label}</span>
      {item.submenu && <ChevronRight className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />}
    </button>
  );
}

export function ContextMenu({ children }: { children: React.ReactNode }) {
  const { open } = useContextMenu();

  return React.Children.only(children) ? React.cloneElement(children as React.ReactElement<any>, {
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
    },
  } as any) : null;
}

export function ContextMenuTrigger({ children }: { children: React.ReactNode }) {
  const { open } = useContextMenu();

  return React.Children.only(children) ? React.cloneElement(children as React.ReactElement<any>, {
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
    },
  } as any) : null;
}

export function ContextMenuItem({ children, className, ...props }: { children: React.ReactNode; className?: string } & Omit<ContextMenuItem, 'label'>) {
  return <ContextMenuItemComponent item={{ label: children as string, ...props, className } as ContextMenuItem & { className?: string }} index={0} onClose={() => {}} onSubmenu={() => {}} />;
}

export function ContextMenuSeparator() {
  return <div className="h-px bg-[var(--border-subtle)] my-1 mx-2" role="separator" />;
}