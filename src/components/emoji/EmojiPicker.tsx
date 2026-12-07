'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Smile, Heart, ThumbsUp, Laugh, Frown, Angry, Rocket, Star, Zap, PartyPopper, User, PawPrint, Coffee, Plane, Gamepad2, Package, Award, Flag } from 'lucide-react';
import twemoji from 'twemoji';
import { cn } from '@/utils/cn';

const EMOJI_CATEGORIES = [
  { id: 'frequent', name: 'Frequent', icon: <Heart className="w-4 h-4" /> },
  { id: 'smileys', name: 'Smileys', icon: <Smile className="w-4 h-4" /> },
  { id: 'people', name: 'People', icon: <User className="w-4 h-4" /> },
  { id: 'animals', name: 'Animals', icon: <PawPrint className="w-4 h-4" /> },
  { id: 'food', name: 'Food', icon: <Coffee className="w-4 h-4" /> },
  { id: 'activities', name: 'Activities', icon: <Gamepad2 className="w-4 h-4" /> },
  { id: 'travel', name: 'Travel', icon: <Plane className="w-4 h-4" /> },
  { id: 'objects', name: 'Objects', icon: <Package className="w-4 h-4" /> },
  { id: 'symbols', name: 'Symbols', icon: <Award className="w-4 h-4" /> },
  { id: 'flags', name: 'Flags', icon: <Flag className="w-4 h-4" /> },
];

const EMOJI_DATA: Record<string, { char: string; name: string; keywords: string[] }[]> = {
  frequent: [
    { char: '😀', name: 'grinning', keywords: ['face', 'smile', 'happy'] },
    { char: '😂', name: 'joy', keywords: ['face', 'laugh', 'tears'] },
    { char: '😍', name: 'heart_eyes', keywords: ['face', 'love', 'heart'] },
    { char: '😭', name: 'cry', keywords: ['face', 'sad', 'tears'] },
    { char: '😡', name: 'angry', keywords: ['face', 'mad', 'rage'] },
    { char: '👍', name: 'thumbs_up', keywords: ['hand', 'approve', 'good'] },
    { char: '👎', name: 'thumbs_down', keywords: ['hand', 'disapprove', 'bad'] },
    { char: '❤️', name: 'heart', keywords: ['love', 'like'] },
    { char: '🔥', name: 'fire', keywords: ['hot', 'lit', 'flame'] },
    { char: '✨', name: 'sparkles', keywords: ['star', 'magic', 'clean'] },
    { char: '🎉', name: 'party', keywords: ['celebrate', 'congrats'] },
    { char: '🚀', name: 'rocket', keywords: ['launch', 'fast', 'ship'] },
  ],
  smileys: [
    { char: '😀', name: 'grinning', keywords: ['face', 'smile'] },
    { char: '😃', name: 'smiley', keywords: ['face', 'happy'] },
    { char: '😄', name: 'smile', keywords: ['face', 'happy'] },
    { char: '😁', name: 'grin', keywords: ['face', 'smile'] },
    { char: '😆', name: 'laughing', keywords: ['face', 'laugh'] },
    { char: '😅', name: 'sweat_smile', keywords: ['face', 'sweat'] },
    { char: '🤣', name: 'rofl', keywords: ['face', 'laugh', 'floor'] },
    { char: '😂', name: 'joy', keywords: ['face', 'tears', 'laugh'] },
    { char: '🙂', name: 'slight_smile', keywords: ['face', 'smile'] },
    { char: '🙃', name: 'upside_down', keywords: ['face', 'silly'] },
    { char: '😉', name: 'wink', keywords: ['face', 'flirt'] },
    { char: '😊', name: 'blush', keywords: ['face', 'happy'] },
    { char: '😇', name: 'innocent', keywords: ['face', 'angel'] },
    { char: '🥰', name: 'hearts', keywords: ['face', 'love'] },
    { char: '😍', name: 'heart_eyes', keywords: ['face', 'love'] },
    { char: '🤩', name: 'star_struck', keywords: ['face', 'star'] },
    { char: '😘', name: 'kiss', keywords: ['face', 'love'] },
    { char: '😗', name: 'kissing', keywords: ['face', 'love'] },
    { char: '☺️', name: 'relaxed', keywords: ['face', 'smile'] },
    { char: '😚', name: 'kissing_closed', keywords: ['face', 'love'] },
    { char: '😙', name: 'kissing_smiling', keywords: ['face', 'love'] },
    { char: '🥲', name: 'smiling_tear', keywords: ['face', 'happy', 'cry'] },
    { char: '😋', name: 'yum', keywords: ['face', 'tongue', 'food'] },
    { char: '😛', name: 'stuck_out_tongue', keywords: ['face', 'tongue'] },
    { char: '😜', name: 'stuck_out_tongue_winking', keywords: ['face', 'tongue', 'wink'] },
    { char: '🤪', name: 'zany', keywords: ['face', 'crazy'] },
    { char: '😝', name: 'stuck_out_tongue_closed', keywords: ['face', 'tongue'] },
    { char: '🤑', name: 'money_mouth', keywords: ['face', 'rich'] },
    { char: '🤗', name: 'hugs', keywords: ['face', 'hug'] },
    { char: '🤭', name: 'hand_over_mouth', keywords: ['face', 'oops'] },
    { char: '🤫', name: 'shushing', keywords: ['face', 'quiet'] },
    { char: '🤔', name: 'thinking', keywords: ['face', 'think'] },
    { char: '🤐', name: 'zipper_mouth', keywords: ['face', 'secret'] },
    { char: '🤨', name: 'raised_eyebrow', keywords: ['face', 'skeptical'] },
    { char: '😐', name: 'neutral', keywords: ['face', 'meh'] },
    { char: '😑', name: 'expressionless', keywords: ['face', 'blank'] },
    { char: '😶', name: 'no_mouth', keywords: ['face', 'silent'] },
    { char: '😏', name: 'smirk', keywords: ['face', 'smug'] },
    { char: '😒', name: 'unamused', keywords: ['face', 'meh'] },
    { char: '🙄', name: 'roll_eyes', keywords: ['face', 'annoyed'] },
    { char: '😬', name: 'grimace', keywords: ['face', 'awkward'] },
    { char: '🤥', name: 'lying', keywords: ['face', 'liar'] },
    { char: '😌', name: 'relieved', keywords: ['face', 'relaxed'] },
    { char: '😔', name: 'pensive', keywords: ['face', 'sad'] },
    { char: '😪', name: 'sleepy', keywords: ['face', 'tired'] },
    { char: '🤤', name: 'drooling', keywords: ['face', 'hungry'] },
    { char: '😴', name: 'sleeping', keywords: ['face', 'sleep'] },
    { char: '😷', name: 'mask', keywords: ['face', 'sick'] },
    { char: '🤒', name: 'thermometer', keywords: ['face', 'sick'] },
    { char: '🤕', name: 'bandage', keywords: ['face', 'hurt'] },
    { char: '🤢', name: 'nauseated', keywords: ['face', 'sick'] },
    { char: '🤮', name: 'vomiting', keywords: ['face', 'sick'] },
    { char: '🤧', name: 'sneeze', keywords: ['face', 'sick'] },
    { char: '🥵', name: 'hot_face', keywords: ['face', 'hot'] },
    { char: '🥶', name: 'cold_face', keywords: ['face', 'cold'] },
    { char: '🥴', name: 'woozy', keywords: ['face', 'dizzy'] },
    { char: '😵', name: 'dizzy', keywords: ['face', 'dead'] },
    { char: '🤯', name: 'exploding_head', keywords: ['face', 'mind_blown'] },
    { char: '🤠', name: 'cowboy', keywords: ['face', 'hat'] },
    { char: '🥳', name: 'partying', keywords: ['face', 'party'] },
    { char: '😎', name: 'cool', keywords: ['face', 'sunglasses'] },
    { char: '🤓', name: 'nerd', keywords: ['face', 'glasses'] },
    { char: '🧐', name: 'monocle', keywords: ['face', 'fancy'] },
    { char: '😕', name: 'confused', keywords: ['face', 'huh'] },
    { char: '😟', name: 'worried', keywords: ['face', 'concern'] },
    { char: '🙁', name: 'slight_frown', keywords: ['face', 'sad'] },
    { char: '☹️', name: 'frown', keywords: ['face', 'sad'] },
    { char: '😮', name: 'open_mouth', keywords: ['face', 'surprise'] },
    { char: '😯', name: 'hushed', keywords: ['face', 'shock'] },
    { char: '😲', name: 'astonished', keywords: ['face', 'shock'] },
    { char: '😳', name: 'flushed', keywords: ['face', 'embarrassed'] },
    { char: '🥺', name: 'pleading', keywords: ['face', 'puppy_eyes'] },
    { char: '😦', name: 'frown_open', keywords: ['face', 'sad'] },
    { char: '😧', name: 'anguished', keywords: ['face', 'pain'] },
    { char: '😨', name: 'fearful', keywords: ['face', 'scared'] },
    { char: '😰', name: 'cold_sweat', keywords: ['face', 'anxious'] },
    { char: '😥', name: 'disappointed_relieved', keywords: ['face', 'sad'] },
    { char: '😢', name: 'cry', keywords: ['face', 'tears', 'sad'] },
    { char: '😭', name: 'sob', keywords: ['face', 'cry', 'sad'] },
    { char: '😱', name: 'scream', keywords: ['face', 'scared'] },
    { char: '😖', name: 'confounded', keywords: ['face', 'frustrated'] },
    { char: '😣', name: 'persevere', keywords: ['face', 'struggle'] },
    { char: '😞', name: 'disappointed', keywords: ['face', 'sad'] },
    { char: '😓', name: 'sweat', keywords: ['face', 'stress'] },
    { char: '😩', name: 'weary', keywords: ['face', 'tired'] },
    { char: '😫', name: 'tired', keywords: ['face', 'exhausted'] },
    { char: '🥱', name: 'yawning', keywords: ['face', 'tired'] },
    { char: '😤', name: 'steam', keywords: ['face', 'angry'] },
    { char: '😡', name: 'angry', keywords: ['face', 'mad'] },
    { char: '😠', name: 'rage', keywords: ['face', 'mad'] },
    { char: '🤬', name: 'cursing', keywords: ['face', 'angry'] },
    { char: '😈', name: 'devil', keywords: ['face', 'evil'] },
    { char: '👿', name: 'angry_devil', keywords: ['face', 'evil'] },
    { char: '💀', name: 'skull', keywords: ['face', 'dead'] },
    { char: '☠️', name: 'skull_crossbones', keywords: ['face', 'dead', 'danger'] },
    { char: '💩', name: 'poop', keywords: ['face', 'poop'] },
    { char: '🤡', name: 'clown', keywords: ['face', 'clown'] },
    { char: '👻', name: 'ghost', keywords: ['halloween', 'spooky'] },
    { char: '👽', name: 'alien', keywords: ['space', 'ufo'] },
    { char: '👾', name: 'space_invader', keywords: ['game', 'alien'] },
    { char: '🤖', name: 'robot', keywords: ['bot', 'ai'] },
  ],
  people: [],
  animals: [],
  food: [],
  activities: [],
  travel: [],
  objects: [],
  symbols: [],
  flags: [],
};

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ onEmojiSelect, onClose }: EmojiPickerProps) {
  const [activeCategory, setActiveCategory] = useState('frequent');
  const [searchQuery, setSearchQuery] = useState('');
  const [frequentEmojis, setFrequentEmojis] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem('phantom-frequent-emojis');
    if (stored) {
      setFrequentEmojis(JSON.parse(stored));
    }
    searchRef.current?.focus();
  }, []);

  const addToFrequent = (emoji: string) => {
    setFrequentEmojis((prev) => {
      const next = [emoji, ...prev.filter((e) => e !== emoji)].slice(0, 20);
      localStorage.setItem('phantom-frequent-emojis', JSON.stringify(next));
      return next;
    });
  };

  const handleEmojiClick = (emoji: string) => {
    onEmojiSelect(emoji);
    addToFrequent(emoji);
  };

  const getCategoryEmojis = (category: string) => {
    if (category === 'frequent') {
      return frequentEmojis.map((char) => ({ char, name: '', keywords: [] }));
    }
    return EMOJI_DATA[category] || [];
  };

  const filteredEmojis = useMemo(() => {
    const emojis = getCategoryEmojis(activeCategory);
    if (!searchQuery.trim()) return emojis;

    const terms = searchQuery.toLowerCase().split(' ').filter(Boolean);
    return emojis.filter((e) =>
      terms.every((term) =>
        e.name.toLowerCase().includes(term) ||
        e.keywords.some((k) => k.toLowerCase().includes(term))
      )
    );
  }, [activeCategory, searchQuery, frequentEmojis]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden w-80"
      role="dialog"
      aria-label="Emoji picker"
    >
      <div className="flex items-center gap-2 p-3 border-b border-[var(--border-subtle)]">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search emojis..."
            className="w-full pl-10 pr-8 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none text-sm"
          />
          {searchQuery && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex border-b border-[var(--border-subtle)] overflow-x-auto pb-1 px-2" role="tablist">
        {EMOJI_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
              'whitespace-nowrap flex-shrink-0',
              activeCategory === cat.id
                ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            )}
            onClick={() => { setActiveCategory(cat.id); setSearchQuery(''); }}
            role="tab"
            aria-selected={activeCategory === cat.id}
          >
            {cat.icon}
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      <div className="max-h-[300px] overflow-y-auto p-2" role="tabpanel">
        {filteredEmojis.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-[var(--text-muted)]">
            <Search className="w-8 h-8 mb-2 opacity-50" />
            <p>No emojis found</p>
          </div>
        ) : (
          <div className="grid grid-cols-8 gap-1">
            {filteredEmojis.map((emoji) => (
              <button
                key={emoji.char}
                className={cn(
                  'aspect-square rounded-lg flex items-center justify-center',
                  'text-2xl transition-all duration-100',
                  'hover:bg-[var(--bg-hover)] hover:scale-125',
                  'focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]'
                )}
                onClick={() => handleEmojiClick(emoji.char)}
                aria-label={emoji.name || emoji.char}
              >
                {twemoji.parse(emoji.char)}
              </button>
            ))}
          </div>
        )}

        {!searchQuery && activeCategory !== 'frequent' && frequentEmojis.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              <Heart className="w-3 h-3" />
              Frequent
            </div>
            <div className="grid grid-cols-8 gap-1 px-2">
              {frequentEmojis.map((char) => (
                <button
                  key={char}
                  className={cn(
                    'aspect-square rounded-lg flex items-center justify-center',
                    'text-2xl transition-all duration-100',
                    'hover:bg-[var(--bg-hover)] hover:scale-125'
                  )}
                  onClick={() => handleEmojiClick(char)}
                  aria-label={char}
                >
                  {twemoji.parse(char)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <kbd className="px-1.5 py-0.5 bg-[var(--bg-base)] rounded text-[var(--text-primary)]">Esc</kbd>
          <span>to close</span>
        </div>
        <button
          className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

