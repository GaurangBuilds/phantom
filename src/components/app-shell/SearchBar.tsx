'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Filter, Hash, Users, MessageSquare, Bell, ChevronDown } from 'lucide-react';
import { useUIStore, useServerStore, useDMStore, useMessageStore, useAuthStore } from '@/store';
import { cn } from '@/utils/cn';

export function SearchBar() {
  const { setSearchQuery, setSearchResults, searchQuery, searchResults, setCommandPaletteOpen } =
    useUIStore();
  const { servers, currentServerId } = useServerStore();
  const { dmChannels } = useDMStore();
  const { messages } = useMessageStore();
  const { user } = useAuthStore();
  const [showResults, setShowResults] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowResults(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const maxIndex = getFilteredResults().length - 1;
      setSelectedIndex(prev => Math.min(prev + 1, maxIndex));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const results = getFilteredResults();
      if (results[selectedIndex]) {
        results[selectedIndex].action();
        setShowResults(false);
        setSearchQuery('');
      }
    } else if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      setCommandPaletteOpen(true);
    }
  };

  const getFilteredResults = () => {
    if (!searchQuery.trim()) return [];

    const results: any[] = [];
    const terms = searchQuery.toLowerCase().split(' ').filter(Boolean);

    // Search servers
    servers.forEach(server => {
      if (terms.every(t => server.name.toLowerCase().includes(t))) {
        results.push({
          id: `server-${server.id}`,
          label: server.name,
          description: 'Server',
          icon: <Hash className="h-4 w-4" />,
          action: () => {
            useServerStore.getState().setCurrentServer(server.id);
          },
        });
      }
    });

    // Search DMs
    dmChannels.forEach(dm => {
      const otherUser = dm.recipients?.find((u: any) => u.id !== user?.id);
      const name = otherUser?.username || dm.name || 'Direct Message';
      if (terms.every(t => name.toLowerCase().includes(t))) {
        results.push({
          id: `dm-${dm.id}`,
          label: name,
          description: 'Direct Message',
          icon: <MessageSquare className="h-4 w-4" />,
          action: () => {
            useDMStore.getState().setCurrentDM(dm.id);
          },
        });
      }
    });

    // Search messages
    Object.entries(messages).forEach(([channelId, channelMessages]) => {
      channelMessages.forEach(msg => {
        if (terms.every(t => msg.content.toLowerCase().includes(t))) {
          results.push({
            id: `msg-${msg.id}`,
            label: msg.content.slice(0, 50),
            description: `Message in ${channelId}`,
            icon: <MessageSquare className="h-4 w-4" />,
            action: () => {
              /* Jump to message */
            },
          });
        }
      });
    });

    return results.slice(0, 10);
  };

  const filteredResults = getFilteredResults();

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(e.target as Node) &&
        resultsRef.current &&
        !resultsRef.current.contains(e.target as Node)
      ) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative h-10 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] px-3">
      <div className="relative w-full max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={e => {
            setSearchQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
          onKeyDown={handleKeyDown}
          placeholder="Search or jump to... (Ctrl+K)"
          className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] py-2 pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-[var(--border-focus)] focus:outline-none"
        />
        {searchQuery && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            onClick={() => {
              setSearchQuery('');
              setShowResults(false);
            }}
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showResults && searchQuery && (
          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute left-3 right-3 top-full z-50 mt-2 max-h-[400px] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-base)] shadow-2xl"
            role="listbox"
          >
            {filteredResults.length === 0 ? (
              <div className="p-6 text-center text-[var(--text-muted)]">
                <Search className="mx-auto mb-2 h-8 w-8 opacity-50" />
                <p className="text-sm">No results for "{searchQuery}"</p>
              </div>
            ) : (
              <div className="py-1">
                {filteredResults.map((result, index) => (
                  <motion.button
                    key={result.id}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2.5 text-left',
                      'transition-colors duration-100',
                      index === selectedIndex
                        ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    )}
                    onClick={() => {
                      result.action();
                      setShowResults(false);
                      setSearchQuery('');
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                    role="option"
                    aria-selected={index === selectedIndex}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                  >
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center text-[var(--text-muted)]">
                      {result.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{result.label}</p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {result.description}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
