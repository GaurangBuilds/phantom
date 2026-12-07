'use client';

import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';

interface TooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'top' | 'bottom' | 'left' | 'right';
  offset?: number;
  open?: boolean;
  delay?: number;
}

export function Tooltip({ content, children, position = 'top', offset = 8, open, delay = 500 }: TooltipProps) {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);
  const childRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const updatePosition = () => {
    if (!childRef.current || !tooltipRef.current) return;

    const rect = childRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let x = 0;
    let y = 0;

    switch (position) {
      case 'top':
        x = rect.left + rect.width / 2 - tooltipRect.width / 2;
        y = rect.top - tooltipRect.height - offset;
        if (x < 8) x = 8;
        if (x + tooltipRect.width > viewportWidth - 8) x = viewportWidth - tooltipRect.width - 8;
        if (y < 8) {
          setTooltipPosition({ x: rect.left + rect.width / 2, y: rect.bottom + offset });
          return;
        }
        break;
      case 'bottom':
        x = rect.left + rect.width / 2 - tooltipRect.width / 2;
        y = rect.bottom + offset;
        if (x < 8) x = 8;
        if (x + tooltipRect.width > viewportWidth - 8) x = viewportWidth - tooltipRect.width - 8;
        if (y + tooltipRect.height > viewportHeight - 8) {
          setTooltipPosition({ x: rect.left + rect.width / 2, y: rect.top - tooltipRect.height - offset });
          return;
        }
        break;
      case 'left':
        x = rect.left - tooltipRect.width - offset;
        y = rect.top + rect.height / 2 - tooltipRect.height / 2;
        if (x < 8) {
          setTooltipPosition({ x: rect.right + offset, y: rect.top + rect.height / 2 - tooltipRect.height / 2 });
          return;
        }
        break;
      case 'right':
        x = rect.right + offset;
        y = rect.top + rect.height / 2 - tooltipRect.height / 2;
        if (x + tooltipRect.width > viewportWidth - 8) {
          setTooltipPosition({ x: rect.left - tooltipRect.width - offset, y: rect.top + rect.height / 2 - tooltipRect.height / 2 });
          return;
        }
        break;
    }

    setTooltipPosition({ x, y });
  };

  const showTooltip = () => {
    timerRef.current = setTimeout(() => {
      setIsVisible(true);
      requestAnimationFrame(updatePosition);
    }, delay);
  };

  const hideTooltip = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsVisible(false);
  };

  useEffect(() => {
    if (open !== undefined) {
      if (open) showTooltip();
      else hideTooltip();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [open]);

  const handleMouseEnter = () => showTooltip();
  const handleMouseLeave = () => hideTooltip();
  const handleFocus = () => showTooltip();
  const handleBlur = () => hideTooltip();

  const childWithProps = (
    <span
      ref={childRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {children}
    </span>
  );

  const tooltip = (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          ref={tooltipRef}
          className={cn(
            'absolute z-[var(--z-tooltip)] px-2.5 py-1.5',
            'bg-[var(--bg-deep)] text-[var(--text-primary)] text-xs font-medium',
            'rounded-lg shadow-lg border border-[var(--border-subtle)]',
            'whitespace-nowrap pointer-events-none'
          )}
          style={{ left: tooltipPosition.x, top: tooltipPosition.y }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.1 }}
          role="tooltip"
        >
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {childWithProps}
      {typeof window !== 'undefined' && createPortal(tooltip, document.body)}
    </>
  );
}

interface TooltipProviderProps {
  children: React.ReactNode;
}

const TooltipContext = createContext<{ showTooltip: (content: string) => void; hideTooltip: () => void } | null>(null);

export function TooltipProvider({ children }: TooltipProviderProps) {
  return (
    <TooltipContext.Provider value={{ showTooltip: () => {}, hideTooltip: () => {} }}>
      {children}
    </TooltipContext.Provider>
  );
}