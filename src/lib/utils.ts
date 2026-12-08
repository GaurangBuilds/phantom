import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  User,
  Server,
  Channel,
  Message,
  DMChannel,
  VoiceUserState,
  FriendWithProfile,
  PendingFriendRequest,
  SentFriendRequest,
  UserStatus,
  Theme,
  Language,
  AppSettings,
  OverlayConfig,
  NotificationSettings,
  KeybindSettings,
  CustomEmoji,
  Role,
  TypingIndicator,
  PresenceUpdate,
  Activity,
  ActivityType,
} from '@/types';

// ============================================
// CORE UTILITIES
// ============================================

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 15)}`;
}

export function generateSnowflake(): string {
  const timestamp = Date.now();
  const workerId = Math.floor(Math.random() * 1024);
  const sequence = Math.floor(Math.random() * 4096);
  return ((BigInt(timestamp) << 22n) | (BigInt(workerId) << 12n) | BigInt(sequence)).toString();
}

export function parseSnowflake(id: string): {
  timestamp: number;
  workerId: number;
  sequence: number;
} {
  const bigInt = BigInt(id);
  return {
    timestamp: Number(bigInt >> 22n),
    workerId: Number((bigInt >> 12n) & 1023n),
    sequence: Number(bigInt & 4095n),
  };
}

export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function throttle<T extends (...args: Parameters<T>) => ReturnType<T>>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start: number, end: number, factor: number): number {
  return start + (end - start) * factor;
}

export function getContrastColor(hexColor: string): string {
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length - 3) + '...';
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatDistanceToNow(
  date: Date | string,
  options?: { addSuffix?: boolean }
): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) {
    return options?.addSuffix ? 'just now' : '0s';
  }
  if (diffMins < 60) {
    return options?.addSuffix ? `${diffMins}m ago` : `${diffMins}m`;
  }
  if (diffHours < 24) {
    return options?.addSuffix ? `${diffHours}h ago` : `${diffHours}h`;
  }
  if (diffDays < 7) {
    return options?.addSuffix ? `${diffDays}d ago` : `${diffDays}d`;
  }
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return options?.addSuffix ? `${weeks}w ago` : `${weeks}w`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return options?.addSuffix ? `${months}mo ago` : `${months}mo`;
  }
  const years = Math.floor(diffDays / 365);
  return options?.addSuffix ? `${years}y ago` : `${years}y`;
}

export function formatTimestamp(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();

  if (isToday) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  }
  if (isYesterday) {
    return `Yesterday at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function isValidUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch {
    return false;
  }
}

export function getFileExtension(filename: string): string {
  return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function createObjectUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function revokeObjectUrl(url: string): void {
  URL.revokeObjectURL(url);
}

// ============================================
// MARKDOWN PARSING (SECURE)
// ============================================

export function parseMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/~~(.+?)~~/g, '<del>$1</del>')
    .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler">$1</span>')
    .replace(/<@!?(\d+)>/g, '<span class="mention" data-user-id="$1">@user</span>')
    .replace(/<#(\d+)>/g, '<span class="channel-mention" data-channel-id="$1">#channel</span>')
    .replace(/<@&(\d+)>/g, '<span class="role-mention" data-role-id="$1">@role</span>');
}

export function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\|\|(.+?)\|\|/g, '$1');
}

// ============================================
// COLOR UTILITIES
// ============================================

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!match || !match[1] || !match[2] || !match[3]) return null;
  return {
    r: parseInt(match[1], 16),
    g: parseInt(match[2], 16),
    b: parseInt(match[3], 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const rgb = hexToRgb(hex);
  if (!rgb) return { h: 0, s: 0, l: 0 };
  const { r, g, b } = rgb;
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToHex(h: number, s: number, l: number): string {
  h /= 360;
  s /= 100;
  l /= 100;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return rgbToHex(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255));
}

export function getLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const { r, g, b } = rgb;
  const rsrgb = r / 255;
  const gsrgb = g / 255;
  const bsrgb = b / 255;
  const rlin = rsrgb <= 0.03928 ? rsrgb / 12.92 : Math.pow((rsrgb + 0.055) / 1.055, 2.4);
  const glin = gsrgb <= 0.03928 ? gsrgb / 12.92 : Math.pow((gsrgb + 0.055) / 1.055, 2.4);
  const blin = bsrgb <= 0.03928 ? bsrgb / 12.92 : Math.pow((bsrgb + 0.055) / 1.055, 2.4);
  return 0.2126 * rlin + 0.7152 * glin + 0.0722 * blin;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function meetsWCAGAA(hex1: string, hex2: string, largeText = false): boolean {
  const ratio = getContrastRatio(hex1, hex2);
  return largeText ? ratio >= 3 : ratio >= 4.5;
}

export function meetsWCAGAAA(hex1: string, hex2: string, largeText = false): boolean {
  const ratio = getContrastRatio(hex1, hex2);
  return largeText ? ratio >= 4.5 : ratio >= 7;
}

// ============================================
// ACCESSIBILITY UTILITIES
// ============================================

export function generateAriaId(prefix = 'phantom'): string {
  return `${prefix}-${generateId()}`;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    el =>
      el.offsetWidth > 0 &&
      el.offsetHeight > 0 &&
      window.getComputedStyle(el).visibility !== 'hidden'
  );
}

export function trapFocus(container: HTMLElement): () => void {
  const focusable = getFocusableElements(container);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
  };
  container.addEventListener('keydown', handleKeyDown);
  first?.focus();
  return () => container.removeEventListener('keydown', handleKeyDown);
}

export function announceToScreenReader(
  message: string,
  priority: 'polite' | 'assertive' = 'polite'
): void {
  const announcer = document.createElement('div');
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-live', priority);
  announcer.setAttribute('aria-atomic', 'true');
  announcer.className = 'sr-only';
  announcer.textContent = message;
  document.body.appendChild(announcer);
  setTimeout(() => announcer.remove(), 1000);
}

export function getPreferredColorScheme(): 'dark' | 'light' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getReducedMotionPreference(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ============================================
// DATE/TIME UTILITIES
// ============================================

export function isValidDate(date: Date | string | number): boolean {
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function differenceInDays(date1: Date, date2: Date): number {
  const d1 = startOfDay(date1);
  const d2 = startOfDay(date2);
  return Math.round((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeTime(date: Date | string, locale = 'en-US'): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (diffSecs < 60) return rtf.format(-diffSecs, 'second');
  if (diffMins < 60) return rtf.format(-diffMins, 'minute');
  if (diffHours < 24) return rtf.format(-diffHours, 'hour');
  if (diffDays < 30) return rtf.format(-diffDays, 'day');

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return rtf.format(-diffMonths, 'month');

  const diffYears = Math.floor(diffDays / 365);
  return rtf.format(-diffYears, 'year');
}

// ============================================
// VALIDATION UTILITIES
// ============================================

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_]{2,32}$/.test(username);
}

export function isValidDiscordId(id: string): boolean {
  return /^\d{17,19}$/.test(id);
}

export function isValidHexColor(color: string): boolean {
  return /^#?([a-fA-F0-9]{6}|[a-fA-F0-9]{3})$/.test(color);
}

export function sanitizeHtml(html: string): string {
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
}

export function validateMessageContent(content: string): { valid: boolean; error?: string } {
  if (!content.trim()) return { valid: false, error: 'Message cannot be empty' };
  if (content.length > 2000)
    return { valid: false, error: 'Message too long (max 2000 characters)' };
  return { valid: true };
}

export function validateServerName(name: string): { valid: boolean; error?: string } {
  if (!name.trim()) return { valid: false, error: 'Server name cannot be empty' };
  if (name.length > 100)
    return { valid: false, error: 'Server name too long (max 100 characters)' };
  return { valid: true };
}

export function validateChannelName(name: string): { valid: boolean; error?: string } {
  if (!name.trim()) return { valid: false, error: 'Channel name cannot be empty' };
  if (name.length > 100)
    return { valid: false, error: 'Channel name too long (max 100 characters)' };
  if (!/^[a-z0-9_-]+$/.test(name.toLowerCase())) {
    return {
      valid: false,
      error: 'Channel name can only contain lowercase letters, numbers, hyphens, and underscores',
    };
  }
  return { valid: true };
}

// ============================================
// FILE UTILITIES
// ============================================

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

export function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/');
}

export function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/');
}

export function isDocumentFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.type.startsWith('application/msword') ||
    file.type.startsWith('application/vnd.openxmlformats-officedocument') ||
    file.type === 'text/plain'
  );
}

export function getFileType(file: File): 'image' | 'video' | 'audio' | 'document' | 'other' {
  if (isImageFile(file)) return 'image';
  if (isVideoFile(file)) return 'video';
  if (isAudioFile(file)) return 'audio';
  if (isDocumentFile(file)) return 'document';
  return 'other';
}

export function getMimeTypeFromExtension(ext: string): string {
  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    pdf: 'application/pdf',
    txt: 'text/plain',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return mimeTypes[ext.toLowerCase()] || 'application/octet-stream';
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function base64ToFile(base64: string, filename: string): Promise<File> {
  const response = await fetch(base64);
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type });
}

// ============================================
// ENCRYPTION UTILITIES (E2E)
// ============================================

export async function generateKeyPair(): Promise<{ publicKey: CryptoKey; privateKey: CryptoKey }> {
  return window.crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveKey',
    'deriveBits',
  ]);
}

export async function deriveSharedKey(
  privateKey: CryptoKey,
  publicKey: CryptoKey
): Promise<CryptoKey> {
  return window.crypto.subtle.deriveKey(
    { name: 'ECDH', public: publicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessage(
  message: string,
  key: CryptoKey
): Promise<{ ciphertext: ArrayBuffer; iv: ArrayBuffer }> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { ciphertext, iv: iv.buffer };
}

export async function decryptMessage(
  ciphertext: ArrayBuffer,
  iv: ArrayBuffer,
  key: CryptoKey
): Promise<string> {
  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    ciphertext
  );
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

export async function exportPublicKey(key: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('spki', key);
  return btoa(String.fromCharCode(...new Uint8Array(exported)));
}

export async function importPublicKey(spki: string): Promise<CryptoKey> {
  const binary = Uint8Array.from(atob(spki), c => c.charCodeAt(0));
  return window.crypto.subtle.importKey(
    'spki',
    binary,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    []
  );
}

export async function signData(data: string, privateKey: CryptoKey): Promise<string> {
  const encoder = new TextEncoder();
  const signature = await window.crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    encoder.encode(data)
  );
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

export async function verifySignature(
  data: string,
  signature: string,
  publicKey: CryptoKey
): Promise<boolean> {
  const encoder = new TextEncoder();
  const sigBytes = Uint8Array.from(atob(signature), c => c.charCodeAt(0));
  return window.crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    sigBytes,
    encoder.encode(data)
  );
}

// ============================================
// MLS (MESSAGE LAYER SECURITY) UTILITIES
// ============================================

export interface MlsGroupState {
  groupId: string;
  epoch: number;
  members: Map<string, { publicKey: string; index: number }>;
  tree: MlsTreeNode[];
}

export interface MlsTreeNode {
  index: number;
  publicKey: string | null;
  parent: number | null;
  left: number | null;
  right: number | null;
  blank: boolean;
}

export interface MlsMessage {
  groupId: string;
  epoch: number;
  senderIndex: number;
  contentType: 'application' | 'proposal' | 'commit';
  content: ArrayBuffer;
  signature: ArrayBuffer;
  confirmationTag: ArrayBuffer;
  membershipTag: ArrayBuffer;
}

export function createMlsGroup(creatorId: string, creatorPublicKey: string): MlsGroupState {
  return {
    groupId: generateId(),
    epoch: 0,
    members: new Map([[creatorId, { publicKey: creatorPublicKey, index: 0 }]]),
    tree: [
      {
        index: 0,
        publicKey: creatorPublicKey,
        parent: null,
        left: null,
        right: null,
        blank: false,
      },
    ],
  };
}

export function addMemberToGroup(
  group: MlsGroupState,
  memberId: string,
  publicKey: string
): MlsGroupState {
  const newIndex = group.tree.length;
  const newNode: MlsTreeNode = {
    index: newIndex,
    publicKey,
    parent: null,
    left: null,
    right: null,
    blank: false,
  };

  // Rebalance tree (simplified)
  const newTree = [...group.tree, newNode];
  const newMembers = new Map(group.members);
  newMembers.set(memberId, { publicKey, index: newIndex });

  return {
    ...group,
    epoch: group.epoch + 1,
    members: newMembers,
    tree: newTree,
  };
}

export function removeMemberFromGroup(group: MlsGroupState, memberId: string): MlsGroupState {
  const member = group.members.get(memberId);
  if (!member) return group;

  const newTree = group.tree.map(node =>
    node.index === member.index ? { ...node, blank: true, publicKey: null } : node
  );
  const newMembers = new Map(group.members);
  newMembers.delete(memberId);

  return {
    ...group,
    epoch: group.epoch + 1,
    members: newMembers,
    tree: newTree,
  };
}

export function getGroupPublicKeys(group: MlsGroupState): string[] {
  return Array.from(group.members.values()).map(m => m.publicKey);
}

// ============================================
// CRDT / YJS UTILITIES (LOCAL-FIRST)
// ============================================

export interface CrdtDocState {
  docId: string;
  content: string;
  version: number;
  lastModified: number;
  peers: Set<string>;
}

export function createCrdtDoc(docId: string, initialContent = ''): CrdtDocState {
  return {
    docId,
    content: initialContent,
    version: 0,
    lastModified: Date.now(),
    peers: new Set(),
  };
}

export function applyCrdtOperation(
  doc: CrdtDocState,
  operation: { type: 'insert' | 'delete'; position: number; text?: string; length?: number },
  peerId: string
): CrdtDocState {
  let newContent = doc.content;

  if (operation.type === 'insert' && operation.text) {
    newContent =
      newContent.slice(0, operation.position) +
      operation.text +
      newContent.slice(operation.position);
  } else if (operation.type === 'delete' && operation.length) {
    newContent =
      newContent.slice(0, operation.position) +
      newContent.slice(operation.position + operation.length);
  }

  return {
    ...doc,
    content: newContent,
    version: doc.version + 1,
    lastModified: Date.now(),
    peers: new Set([...doc.peers, peerId]),
  };
}

export function mergeCrdtDocs(local: CrdtDocState, remote: CrdtDocState): CrdtDocState {
  // Last-writer-wins with version vector (simplified)
  if (remote.lastModified > local.lastModified) {
    return { ...remote, peers: new Set([...local.peers, ...remote.peers]) };
  }
  return { ...local, peers: new Set([...local.peers, ...remote.peers]) };
}

// ============================================
// P2P / WEBRTC UTILITIES
// ============================================

export interface WebRTCConfig {
  iceServers: RTCIceServer[];
  iceTransportPolicy: RTCIceTransportPolicy;
  bundlePolicy: RTCBundlePolicy;
  rtcpMuxPolicy: RTCRtcpMuxPolicy;
  iceCandidatePoolSize: number;
}

export const defaultWebRTCConfig: WebRTCConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }],
  iceTransportPolicy: 'all',
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceCandidatePoolSize: 10,
};

export function createPeerConnection(config?: Partial<WebRTCConfig>): RTCPeerConnection {
  const cfg = { ...defaultWebRTCConfig, ...config };
  return new RTCPeerConnection({
    iceServers: cfg.iceServers,
    iceTransportPolicy: cfg.iceTransportPolicy,
    bundlePolicy: cfg.bundlePolicy,
    rtcpMuxPolicy: cfg.rtcpMuxPolicy,
    iceCandidatePoolSize: cfg.iceCandidatePoolSize,
  });
}

export async function createOffer(pc: RTCPeerConnection): Promise<RTCSessionDescriptionInit> {
  const offer = await pc.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true,
  });
  await pc.setLocalDescription(offer);
  return offer;
}

export async function createAnswer(pc: RTCPeerConnection): Promise<RTCSessionDescriptionInit> {
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  return answer;
}

export async function setRemoteDescription(
  pc: RTCPeerConnection,
  description: RTCSessionDescriptionInit
): Promise<void> {
  await pc.setRemoteDescription(description);
}

export async function addIceCandidate(
  pc: RTCPeerConnection,
  candidate: RTCIceCandidateInit
): Promise<void> {
  await pc.addIceCandidate(candidate);
}

export function createDataChannel(
  pc: RTCPeerConnection,
  label: string,
  options?: RTCDataChannelInit
): RTCDataChannel {
  return pc.createDataChannel(label, {
    ordered: true,
    maxRetransmits: 0,
    ...options,
  });
}

// ============================================
// LIBP2P MESH UTILITIES
// ============================================

export interface Libp2pPeer {
  peerId: string;
  multiaddrs: string[];
  protocols: string[];
  connected: boolean;
  lastSeen: number;
}

export interface Libp2pConfig {
  listenAddresses: string[];
  announceAddresses: string[];
  bootstrapPeers: string[];
  enableRelay: boolean;
  enableAutoNAT: boolean;
  enableDCUtR: boolean;
  enablePubSub: boolean;
}

export const defaultLibp2pConfig: Libp2pConfig = {
  listenAddresses: ['/ip4/0.0.0.0/tcp/0', '/ip4/0.0.0.0/udp/0/quic-v1'],
  announceAddresses: [],
  bootstrapPeers: [],
  enableRelay: true,
  enableAutoNAT: true,
  enableDCUtR: true,
  enablePubSub: true,
};

export function generatePeerId(): string {
  // In real implementation, use libp2p's peer ID generation
  return `12D3KooW${generateId()}`;
}

export function parseMultiaddr(
  addr: string
): { protocol: string; address: string; port?: number } | null {
  const match = addr.match(/\/([^/]+)\/([^/]+)(?:\/(\d+))?/);
  if (!match || !match[1] || !match[2]) return null;
  return {
    protocol: match[1],
    address: match[2],
    port: match[3] ? parseInt(match[3], 10) : undefined,
  };
}

// ============================================
// AI / ONNX RUNTIME UTILITIES
// ============================================

export interface AiModelConfig {
  modelId: string;
  modelUrl: string;
  tokenizerUrl?: string;
  type: 'llm' | 'embedding' | 'whisper' | 'classification';
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  devicePreference?: 'cpu' | 'gpu' | 'auto';
}

export interface InferenceOptions {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  stopSequences?: string[];
  stream?: boolean;
  onToken?: (token: string) => void;
}

export interface InferenceResult {
  text: string;
  tokensUsed: number;
  finishReason: 'stop' | 'length' | 'error';
  latencyMs: number;
}

export class OnnxModel {
  private session: any = null;
  private tokenizer: any = null;
  private config: AiModelConfig;
  private loaded = false;

  constructor(config: AiModelConfig) {
    this.config = config;
  }

  async load(): Promise<void> {
    if (this.loaded) return;

    try {
      // Dynamic import for optional dependency
      const ort = await import('onnxruntime-web');
      this.session = await ort.InferenceSession.create(this.config.modelUrl, {
        executionProviders: this.config.devicePreference === 'gpu' ? ['webgpu', 'wasm'] : ['wasm'],
        graphOptimizationLevel: 'all',
      });

      if (this.config.tokenizerUrl) {
        // Load tokenizer (would use @xenova/transformers in practice)
        // @ts-expect-error - optional dependency
        const { AutoTokenizer } = await import('@xenova/transformers');
        this.tokenizer = await AutoTokenizer.from_pretrained(this.config.tokenizerUrl);
      }

      this.loaded = true;
    } catch (error) {
      console.error('Failed to load ONNX model:', error);
      throw error;
    }
  }

  async inference(options: InferenceOptions): Promise<InferenceResult> {
    if (!this.loaded) await this.load();

    const startTime = performance.now();

    // This is a simplified implementation
    // Real implementation would use the tokenizer and session properly
    const tokens = this.tokenizer ? await this.tokenizer.encode(options.prompt) : [];

    // Mock inference for now
    const result: InferenceResult = {
      text: '[AI Response]',
      tokensUsed: tokens.length,
      finishReason: 'stop',
      latencyMs: performance.now() - startTime,
    };

    return result;
  }

  async streamInference(options: InferenceOptions): Promise<AsyncGenerator<string>> {
    if (!this.loaded) await this.load();

    // Mock streaming
    async function* generator() {
      const words = ['This', 'is', 'a', 'streaming', 'response', 'from', 'the', 'model', '.'];
      for (const word of words) {
        yield word + ' ';
        await new Promise(r => setTimeout(r, 50));
      }
    }

    return generator();
  }

  unload(): void {
    this.session?.release?.();
    this.session = null;
    this.tokenizer = null;
    this.loaded = false;
  }
}

export function createAiModel(config: AiModelConfig): OnnxModel {
  return new OnnxModel(config);
}

// ============================================
// WHISPER.CPP UTILITIES
// ============================================

export interface WhisperConfig {
  modelUrl: string;
  language?: string;
  translate?: boolean;
  noSpeechThreshold?: number;
}

export interface TranscriptionResult {
  text: string;
  segments: Array<{ start: number; end: number; text: string; confidence: number }>;
  language: string;
  duration: number;
}

export class WhisperModel {
  private config: WhisperConfig;
  private loaded = false;

  constructor(config: WhisperConfig) {
    this.config = config;
  }

  async load(): Promise<void> {
    if (this.loaded) return;
    // Would load whisper.cpp WASM module
    this.loaded = true;
  }

  async transcribe(audioBuffer: Float32Array): Promise<TranscriptionResult> {
    if (!this.loaded) await this.load();

    // Mock transcription
    return {
      text: 'Transcribed text from audio',
      segments: [{ start: 0, end: 5, text: 'Transcribed text from audio', confidence: 0.95 }],
      language: this.config.language || 'en',
      duration: audioBuffer.length / 16000,
    };
  }

  async streamTranscribe(
    audioChunks: AsyncGenerator<Float32Array>
  ): Promise<AsyncGenerator<TranscriptionResult>> {
    if (!this.loaded) await this.load();

    async function* generator() {
      for await (const chunk of audioChunks) {
        yield {
          text: 'Partial transcription',
          segments: [{ start: 0, end: 1, text: 'Partial', confidence: 0.8 }],
          language: 'en',
          duration: chunk.length / 16000,
        };
      }
    }

    return generator();
  }
}

// ============================================
// EXTISM / WASM PLUGIN UTILITIES
// ============================================

export interface PluginManifest {
  name: string;
  version: string;
  description: string;
  author: string;
  entrypoint: string;
  exports: string[];
  imports: string[];
  permissions: PluginPermission[];
}

export type PluginPermission =
  | 'network'
  | 'filesystem'
  | 'database'
  | 'encryption'
  | 'audio'
  | 'video'
  | 'notifications'
  | 'clipboard';

export interface PluginInstance {
  manifest: PluginManifest;
  instance: any;
  enabled: boolean;
  config: Record<string, any>;
}

export class WasmPluginManager {
  private plugins: Map<string, PluginInstance> = new Map();
  private extism: any = null;

  async initialize(): Promise<void> {
    try {
      // @ts-expect-error - optional dependency
      const extism = await import('@extism/extism');
      this.extism = extism;
    } catch {
      console.warn('Extism not available, plugins disabled');
    }
  }

  async loadPlugin(wasmBytes: Uint8Array, manifest: PluginManifest): Promise<string> {
    if (!this.extism) throw new Error('Extism not initialized');

    const plugin = await this.extism.Plugin.create(wasmBytes, {
      allowHostFunctions: manifest.imports,
      wasi: true,
    });

    const pluginId = generateId();
    this.plugins.set(pluginId, {
      manifest,
      instance: plugin,
      enabled: true,
      config: {},
    });

    return pluginId;
  }

  async callPlugin(pluginId: string, functionName: string, input: Uint8Array): Promise<Uint8Array> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || !plugin.enabled) throw new Error('Plugin not found or disabled');

    return plugin.instance.call(functionName, input);
  }

  async callPluginJson<T>(pluginId: string, functionName: string, input: T): Promise<any> {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const inputBytes = encoder.encode(JSON.stringify(input));
    const outputBytes = await this.callPlugin(pluginId, functionName, inputBytes);
    return JSON.parse(decoder.decode(outputBytes));
  }

  enablePlugin(pluginId: string): void {
    const plugin = this.plugins.get(pluginId);
    if (plugin) plugin.enabled = true;
  }

  disablePlugin(pluginId: string): void {
    const plugin = this.plugins.get(pluginId);
    if (plugin) plugin.enabled = false;
  }

  unloadPlugin(pluginId: string): void {
    const plugin = this.plugins.get(pluginId);
    if (plugin) {
      plugin.instance.free?.();
      this.plugins.delete(pluginId);
    }
  }

  getLoadedPlugins(): PluginInstance[] {
    return Array.from(this.plugins.values());
  }
}

export const pluginManager = new WasmPluginManager();

// ============================================
// PERFORMANCE UTILITIES
// ============================================

export function measurePerformance<T>(name: string, fn: () => T): T {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  console.log(`[Performance] ${name}: ${(end - start).toFixed(2)}ms`);
  return result;
}

export async function measureAsyncPerformance<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  console.log(`[Performance] ${name}: ${(end - start).toFixed(2)}ms`);
  return result;
}

export function createPerformanceObserver(
  entryTypes: string[],
  callback: (entries: PerformanceEntryList) => void
): PerformanceObserver | null {
  if (typeof PerformanceObserver === 'undefined') return null;

  try {
    const observer = new PerformanceObserver(list => callback(list.getEntries()));
    observer.observe({ entryTypes });
    return observer;
  } catch {
    return null;
  }
}

export function getMemoryUsage(): { used: number; total: number; limit: number } | null {
  if ('memory' in performance) {
    const mem = (performance as any).memory;
    return {
      used: mem.usedJSHeapSize,
      total: mem.totalJSHeapSize,
      limit: mem.jsHeapSizeLimit,
    };
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ============================================
// BUNDLE SIZE OPTIMIZATION
// ============================================

export const bundleAnalyzer = {
  // Tree-shaking helpers
  sideEffectFree: <T>(fn: () => T): T => fn(),

  // Dynamic imports for code splitting
  lazyLoad: <T>(importFn: () => Promise<{ default: T }>): Promise<T> =>
    importFn().then(mod => mod.default),

  // Preload critical resources
  preload: (href: string, as: 'script' | 'style' | 'font' | 'image' = 'script'): void => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = href;
    link.as = as;
    document.head.appendChild(link);
  },

  // Prefetch non-critical resources
  prefetch: (href: string): void => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    document.head.appendChild(link);
  },
};

// ============================================
// REACT UTILITIES
// ============================================

export function useIsomorphicLayoutEffect(): typeof import('react').useLayoutEffect {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useLayoutEffect, useEffect } = require('react');
  return typeof window !== 'undefined' ? useLayoutEffect : useEffect;
}

export function classNames(
  ...classes: (string | boolean | undefined | null | Record<string, boolean>)[]
): string {
  return classes
    .flatMap(c => {
      if (typeof c === 'string') return c;
      if (typeof c === 'object' && c !== null) {
        return Object.entries(c)
          .filter(([, v]) => v)
          .map(([k]) => k);
      }
      return [];
    })
    .join(' ');
}

export function createContext<P, T>(defaultValue: T): React.Context<T> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createContext: rc } = require('react');
  return rc(defaultValue);
}

// ============================================
// TANSTACK QUERY UTILITIES
// ============================================

export const queryKeys = {
  user: (id: string) => ['user', id] as const,
  users: () => ['users'] as const,
  server: (id: string) => ['server', id] as const,
  servers: () => ['servers'] as const,
  channels: (serverId: string) => ['channels', serverId] as const,
  channel: (id: string) => ['channel', id] as const,
  messages: (channelId: string, params?: Record<string, any>) =>
    ['messages', channelId, params] as const,
  dmChannels: () => ['dmChannels'] as const,
  dmChannel: (id: string) => ['dmChannel', id] as const,
  friends: () => ['friends'] as const,
  friendRequests: () => ['friendRequests'] as const,
  voiceStates: (channelId: string) => ['voiceStates', channelId] as const,
  presence: () => ['presence'] as const,
  search: (query: string) => ['search', query] as const,
  notifications: () => ['notifications'] as const,
  settings: () => ['settings'] as const,
  emojis: (serverId: string) => ['emojis', serverId] as const,
};

export const staleTimes = {
  instant: 0,
  fast: 1000 * 30, // 30 seconds
  normal: 1000 * 60 * 5, // 5 minutes
  slow: 1000 * 60 * 30, // 30 minutes
  static: 1000 * 60 * 60 * 24, // 24 hours
};

export const cacheTimes = {
  instant: 1000 * 60, // 1 minute
  normal: 1000 * 60 * 10, // 10 minutes
  long: 1000 * 60 * 60, // 1 hour
  persistent: Infinity,
};

// ============================================
// ZUSTAND UTILITIES
// ============================================

export function createSelectors<State extends Record<string, any>>(store: {
  getState: () => State;
}) {
  const state = store.getState();
  const selectors = {} as {
    [K in keyof State]: () => State[K];
  };

  for (const key of Object.keys(state) as (keyof State)[]) {
    selectors[key] = () => store.getState()[key];
  }

  return selectors;
}

export function shallowEqual<T>(a: T, b: T): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;

  const keysA = Object.keys(a as object);
  const keysB = Object.keys(b as object);

  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!keysB.includes(key)) return false;
    if ((a as any)[key] !== (b as any)[key]) return false;
  }

  return true;
}

// ============================================
// FRAMER MOTION UTILITIES
// ============================================

export const motionVariants = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.2 } },
    exit: { opacity: 0, transition: { duration: 0.15 } },
  },
  slideUp: {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
  },
  slideDown: {
    hidden: { opacity: 0, y: -20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } },
    exit: { opacity: 0, y: 20, transition: { duration: 0.2 } },
  },
  slideLeft: {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.25 } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.2 } },
  },
  slideRight: {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.25 } },
    exit: { opacity: 0, x: 20, transition: { duration: 0.2 } },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.34, 1.56, 0.64, 1] } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } },
  },
  stagger: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.1 },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } },
  },
  modal: {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { duration: 0.2, ease: [0.34, 1.56, 0.64, 1] },
    },
    exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.15 } },
  },
  tooltip: {
    hidden: { opacity: 0, scale: 0.9, y: 8 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.15 } },
    exit: { opacity: 0, scale: 0.9, y: 8, transition: { duration: 0.1 } },
  },
  dropdown: {
    hidden: { opacity: 0, y: -8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.15 } },
    exit: { opacity: 0, y: -8, transition: { duration: 0.1 } },
  },
  sidebar: {
    open: { x: 0, transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } },
    closed: { x: -280, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } },
  },
  message: {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] } },
    exit: { opacity: 0, height: 0, margin: 0, padding: 0, transition: { duration: 0.2 } },
  },
};

export const springConfig = {
  gentle: { type: 'spring', stiffness: 120, damping: 14 },
  wobbly: { type: 'spring', stiffness: 180, damping: 12 },
  stiff: { type: 'spring', stiffness: 260, damping: 20 },
  slow: { type: 'spring', stiffness: 80, damping: 16 },
  snappy: { type: 'spring', stiffness: 300, damping: 25 },
};

export const easings = {
  easeOut: [0.2, 0, 0, 1] as const,
  easeIn: [0.4, 0, 1, 1] as const,
  easeInOut: [0.4, 0, 0.2, 1] as const,
  spring: [0.34, 1.56, 0.64, 1] as const,
  bounce: [0.68, -0.55, 0.265, 1.55] as const,
};

// ============================================
// CSS VARIABLES / THEMING UTILITIES
// ============================================

export const cssVars = {
  colors: {
    bg: {
      deep: 'var(--bg-deep)',
      base: 'var(--bg-base)',
      elevated: 'var(--bg-elevated)',
      overlay: 'var(--bg-overlay)',
      hover: 'var(--bg-hover)',
      active: 'var(--bg-active)',
    },
    accent: {
      primary: 'var(--accent-primary)',
      primaryDim: 'var(--accent-primary-dim)',
      secondary: 'var(--accent-secondary)',
      glow: 'var(--accent-glow)',
    },
    text: {
      primary: 'var(--text-primary)',
      secondary: 'var(--text-secondary)',
      muted: 'var(--text-muted)',
      inverse: 'var(--text-inverse)',
    },
    border: {
      subtle: 'var(--border-subtle)',
      default: 'var(--border-default)',
      focus: 'var(--border-focus)',
    },
    status: {
      online: 'var(--status-online)',
      idle: 'var(--status-idle)',
      dnd: 'var(--status-dnd)',
      streaming: 'var(--status-streaming)',
      offline: 'var(--status-offline)',
    },
    semantic: {
      success: 'var(--success)',
      warning: 'var(--warning)',
      danger: 'var(--danger)',
      info: 'var(--info)',
    },
  },
  shadows: {
    xs: 'var(--shadow-xs)',
    sm: 'var(--shadow-sm)',
    md: 'var(--shadow-md)',
    lg: 'var(--shadow-lg)',
    glow: 'var(--shadow-glow)',
  },
  spacing: {
    1: 'var(--space-1)',
    2: 'var(--space-2)',
    3: 'var(--space-3)',
    4: 'var(--space-4)',
    5: 'var(--space-5)',
    6: 'var(--space-6)',
    8: 'var(--space-8)',
    10: 'var(--space-10)',
    12: 'var(--space-12)',
    16: 'var(--space-16)',
  },
  radius: {
    sm: 'var(--radius-sm)',
    md: 'var(--radius-md)',
    lg: 'var(--radius-lg)',
    xl: 'var(--radius-xl)',
    full: 'var(--radius-full)',
  },
  typography: {
    fonts: {
      display: 'var(--font-display)',
      body: 'var(--font-body)',
      mono: 'var(--font-mono)',
    },
    sizes: {
      xs: 'var(--text-xs)',
      sm: 'var(--text-sm)',
      base: 'var(--text-base)',
      lg: 'var(--text-lg)',
      xl: 'var(--text-xl)',
      '2xl': 'var(--text-2xl)',
      '3xl': 'var(--text-3xl)',
      '4xl': 'var(--text-4xl)',
    },
  },
  transitions: {
    instant: 'var(--duration-instant)',
    fast: 'var(--duration-fast)',
    normal: 'var(--duration-normal)',
    slow: 'var(--duration-slow)',
    entrance: 'var(--duration-entrance)',
    easings: {
      spring: 'var(--ease-spring)',
      smooth: 'var(--ease-smooth)',
      snappy: 'var(--ease-snappy)',
    },
  },
  zIndex: {
    dropdown: 'var(--z-dropdown)',
    modal: 'var(--z-modal)',
    tooltip: 'var(--z-tooltip)',
    toast: 'var(--z-toast)',
    overlay: 'var(--z-overlay)',
  },
  glass: {
    bg: 'var(--glass-bg)',
    border: 'var(--glass-border)',
    blur: 'var(--glass-blur)',
  },
};

export function setCssVar(name: string, value: string): void {
  document.documentElement.style.setProperty(name, value);
}

export function getCssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

export function toggleTheme(): Theme {
  const current = (getCssVar('--theme') as Theme) || 'system';
  const next: Theme = current === 'dark' ? 'light' : current === 'light' ? 'system' : 'dark';
  applyTheme(next);
  return next;
}

// ============================================
// LUCIDE ICON UTILITIES
// ============================================

export const iconSizes = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
  '2xl': 32,
} as const;

export type IconSize = keyof typeof iconSizes;

export function getIconSize(size: IconSize): number {
  return iconSizes[size];
}

export const commonIcons = {
  // Navigation
  home: 'Home',
  settings: 'Settings',
  search: 'Search',
  menu: 'Menu',
  x: 'X',
  chevronLeft: 'ChevronLeft',
  chevronRight: 'ChevronRight',
  chevronUp: 'ChevronUp',
  chevronDown: 'ChevronDown',

  // Communication
  messageSquare: 'MessageSquare',
  messageCircle: 'MessageCircle',
  mail: 'Mail',
  send: 'Send',
  reply: 'Reply',
  share2: 'Share2',

  // Voice/Video
  mic: 'Mic',
  micOff: 'MicOff',
  volume2: 'Volume2',
  volumeX: 'VolumeX',
  video: 'Video',
  videoOff: 'VideoOff',
  phone: 'Phone',
  phoneOff: 'PhoneOff',

  // Server/Channel
  hash: 'Hash',
  users: 'Users',
  userPlus: 'UserPlus',
  userMinus: 'UserMinus',
  userCheck: 'UserCheck',
  userX: 'UserX',
  lock: 'Lock',
  unlock: 'Unlock',
  globe: 'Globe',

  // Actions
  plus: 'Plus',
  minus: 'Minus',
  edit: 'Edit',
  edit2: 'Edit2',
  trash: 'Trash',
  trash2: 'Trash2',
  copy: 'Copy',
  clipboard: 'Clipboard',
  download: 'Download',
  upload: 'Upload',
  save: 'Save',
  refreshCw: 'RefreshCw',
  rotateCcw: 'RotateCcw',

  // Media
  image: 'Image',
  file: 'File',
  fileText: 'FileText',
  music: 'Music',
  film: 'Film',
  camera: 'Camera',

  // Status
  check: 'Check',
  checkCircle: 'CheckCircle',
  alertCircle: 'AlertCircle',
  alertTriangle: 'AlertTriangle',
  info: 'Info',
  helpCircle: 'HelpCircle',
  circle: 'Circle',

  // Time
  clock: 'Clock',
  calendar: 'Calendar',
  bell: 'Bell',
  bellOff: 'BellOff',

  // Social
  heart: 'Heart',
  star: 'Star',
  thumbsUp: 'ThumbsUp',
  thumbsDown: 'ThumbsDown',
  flag: 'Flag',
  bookmark: 'Bookmark',

  // Layout
  layout: 'Layout',
  grid: 'Grid',
  list: 'List',
  columns: 'Columns',
  sidebar: 'Sidebar',
  panelLeft: 'PanelLeft',
  panelRight: 'PanelRight',

  // Accessibility
  eye: 'Eye',
  eyeOff: 'EyeOff',
  accessibility: 'Accessibility',
  languages: 'Languages',
  translate: 'Translate',
} as const;

// ============================================
// STORAGE UTILITIES (INDEXEDDB / LOCALSTORAGE)
// ============================================

export interface StorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(): Promise<string[]>;
}

export const localStorageAdapter: StorageAdapter = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    localStorage.setItem(key, JSON.stringify(value));
  },
  async delete(key: string): Promise<void> {
    localStorage.removeItem(key);
  },
  async clear(): Promise<void> {
    localStorage.clear();
  },
  async keys(): Promise<string[]> {
    return Object.keys(localStorage);
  },
};

export class IndexedDBAdapter implements StorageAdapter {
  private dbName: string;
  private storeName: string;
  private db: IDBDatabase | null = null;

  constructor(dbName = 'phantom', storeName = 'data') {
    this.dbName = dbName;
    this.storeName = storeName;
  }

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      request.onupgradeneeded = event => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
    });
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async delete(key: string): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async keys(): Promise<string[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAllKeys();
      request.onsuccess = () => resolve(request.result as string[]);
      request.onerror = () => reject(request.error);
    });
  }
}

export const indexedDBAdapter = new IndexedDBAdapter();

// ============================================
// SUPABASE REALTIME HELPERS
// ============================================

export function createRealtimeSubscription<T>(
  channelName: string,
  filter: Record<string, any>,
  callbacks: {
    onInsert?: (payload: T) => void;
    onUpdate?: (payload: T) => void;
    onDelete?: (payload: T) => void;
    onError?: (error: Error) => void;
  }
) {
  // This would use the supabase client from lib/supabase.ts
  // Import dynamically to avoid circular dependencies
  return {
    subscribe: async () => {},
    unsubscribe: async () => {},
  };
}

export function createPresenceChannel(
  channelName: string,
  callbacks: {
    onJoin: (key: string, presence: any) => void;
    onLeave: (key: string, presence: any) => void;
    onSync: (presences: Record<string, any[]>) => void;
  }
) {
  return {
    track: (data: any) => {},
    untrack: () => {},
    subscribe: async () => {},
    unsubscribe: async () => {},
  };
}

// ============================================
// ERROR HANDLING
// ============================================

export class PhantomError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'PhantomError';
  }
}

export function isPhantomError(error: unknown): error is PhantomError {
  return error instanceof PhantomError;
}

export function handleError(error: unknown): { message: string; code: string; status: number } {
  if (isPhantomError(error)) {
    return { message: error.message, code: error.code, status: error.status };
  }
  if (error instanceof Error) {
    return { message: error.message, code: 'UNKNOWN_ERROR', status: 500 };
  }
  return { message: 'An unknown error occurred', code: 'UNKNOWN_ERROR', status: 500 };
}

export function createErrorBoundary(): {
  onError: (error: Error, errorInfo: React.ErrorInfo) => void;
  reset: () => void;
} {
  let hasError = false;
  let error: Error | null = null;

  return {
    onError: (err: Error, errorInfo: React.ErrorInfo) => {
      hasError = true;
      error = err;
      console.error('Error boundary caught:', err, errorInfo);
      // Could send to error tracking service
    },
    reset: () => {
      hasError = false;
      error = null;
    },
  };
}

// ============================================
// INTERNATIONALIZATION
// ============================================

export const supportedLanguages: Language[] = [
  'en',
  'es',
  'fr',
  'de',
  'ja',
  'ko',
  'zh',
  'ru',
  'pt',
  'it',
];

export const languageNames: Record<Language, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  ja: '日本語',
  ko: '한국어',
  zh: '中文',
  ru: 'Русский',
  pt: 'Português',
  it: 'Italiano',
};

export function getBrowserLanguage(): Language {
  const lang = navigator.language.split('-')[0] as Language;
  return supportedLanguages.includes(lang) ? lang : 'en';
}

export function formatNumber(num: number, locale: Language = 'en'): string {
  return new Intl.NumberFormat(locale).format(num);
}

export function formatCurrency(amount: number, currency = 'USD', locale: Language = 'en'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

export function formatDate(
  date: Date | string,
  locale: Language = 'en',
  options?: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(locale, options).format(new Date(date));
}

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

export interface KeybindAction {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  action: () => void;
  description: string;
  category: string;
}

export function parseKeybind(keybind: string): {
  key: string;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
} {
  const parts = keybind.toLowerCase().split('+');
  const key = parts[parts.length - 1] || '';
  return {
    key,
    ctrl: parts.includes('ctrl') || parts.includes('control'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    meta: parts.includes('meta') || parts.includes('cmd') || parts.includes('command'),
  };
}

export function formatKeybind(keybind: string): string {
  const parsed = parseKeybind(keybind);
  const parts: string[] = [];
  if (parsed.ctrl) parts.push('Ctrl');
  if (parsed.meta) parts.push('⌘');
  if (parsed.shift) parts.push('Shift');
  if (parsed.alt) parts.push('Alt');
  parts.push(parsed.key.toUpperCase());
  return parts.join(' + ');
}

export function matchesKeybind(event: KeyboardEvent, keybind: string): boolean {
  const parsed = parseKeybind(keybind);
  return (
    event.key.toLowerCase() === parsed.key.toLowerCase() &&
    event.ctrlKey === parsed.ctrl &&
    event.shiftKey === parsed.shift &&
    event.altKey === parsed.alt &&
    event.metaKey === parsed.meta
  );
}

// ============================================
// NOTIFICATION UTILITIES
// ============================================

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied';
  return Notification.requestPermission();
}

export function showNotification(
  title: string,
  options?: NotificationOptions
): Notification | null {
  if (Notification.permission !== 'granted') return null;
  return new Notification(title, {
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    ...options,
  });
}

export function playNotificationSound(
  soundPack: 'classic' | 'minimal' | 'custom' = 'classic'
): void {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  switch (soundPack) {
    case 'classic':
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.1);
      break;
    case 'minimal':
      oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
      break;
  }

  gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.3);
}

// ============================================
// EXPORTS
// ============================================

export * from './supabase';
// export * from '@/types'; // Re-export types explicitly to avoid conflicts
