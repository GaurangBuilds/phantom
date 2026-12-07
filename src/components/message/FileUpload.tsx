'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Image, Video, Music, Archive, Loader2, CheckCircle, AlertCircle, Upload } from 'lucide-react';
import { cn } from '@/utils/cn';

interface FileUploadProps {
  attachments: File[];
  onRemove: (index: number) => void;
}

const FILE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  image: Image,
  video: Video,
  audio: Music,
  application: FileText,
  zip: Archive,
};

function getFileIcon(mimeType: string) {
  const category = mimeType.split('/')[0] ?? 'application';
  const Icon = FILE_ICONS[category] || FILE_ICONS['application'];
  if (!Icon) return null;
  return <Icon className="w-5 h-5 text-[var(--text-muted)]" />;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileUpload({ attachments, onRemove }: FileUploadProps) {
  const [uploadProgress, setUploadProgress] = useState<Record<number, number>>({});

  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((file, index) => (
        <motion.div
          key={`${file.name}-${index}`}
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -10 }}
          className="relative flex items-center gap-2 px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg min-w-0"
        >
          <div className="w-10 h-10 rounded-lg bg-[var(--bg-base)] flex items-center justify-center flex-shrink-0 overflow-hidden">
            {file.type.startsWith('image/') ? (
              <img
                src={URL.createObjectURL(file)}
                alt={file.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-5 h-5 text-[var(--text-muted)]">{getFileIcon(file.type)}</div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{file.name}</p>
            <p className="text-xs text-[var(--text-muted)]">{formatFileSize(file.size)}</p>

            {uploadProgress[index] !== undefined && (
              <div className="mt-1 h-1.5 bg-[var(--bg-base)] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[var(--accent-primary)] rounded-full"
                  animate={{ width: `${uploadProgress[index]}%` }}
                  transition={{ duration: 200 }}
                />
              </div>
            )}
          </div>

          <button
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 transition-colors flex-shrink-0"
            onClick={() => onRemove(index)}
            aria-label="Remove file"
            disabled={uploadProgress[index] !== undefined}
          >
            {uploadProgress[index] !== undefined ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <X className="w-4 h-4" />
            )}
          </button>
        </motion.div>
      ))}
    </div>
  );
}

export function FileDropZone({ onFiles, accept, multiple = true, maxSize = 8 * 1024 * 1024 }: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter((file) => {
      if (file.size > maxSize) {
        setError(`File ${file.name} exceeds ${formatFileSize(maxSize)} limit`);
        return false;
      }
      if (accept && !file.type.match(accept.replace('*', '.*'))) {
        setError(`File ${file.name} is not an accepted type`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      onFiles(validFiles);
      setError(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => {
      if (file.size > maxSize) {
        setError(`File ${file.name} exceeds ${formatFileSize(maxSize)} limit`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      onFiles(validFiles);
      setError(null);
    }
    e.target.value = '';
  };

  return (
    <div
      className={cn(
        'relative border-2 border-dashed rounded-xl p-8 text-center transition-colors',
        isDragOver
          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-dim)]'
          : 'border-[var(--border-default)] hover:border-[var(--border-focus)]'
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="sr-only"
      />
      <div className="space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-[var(--bg-elevated)] flex items-center justify-center">
          <Upload className="w-6 h-6 text-[var(--text-muted)]" />
        </div>
        <p className="text-sm font-medium text-[var(--text-primary)]">Drag & drop files here</p>
        <p className="text-xs text-[var(--text-muted)]">or click to browse</p>
        {accept && (
          <p className="text-xs text-[var(--text-muted)]">Accepted: {accept}</p>
        )}
        <p className="text-xs text-[var(--text-muted)]">Max size: {formatFileSize(maxSize)} per file</p>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-[var(--danger)]"
          >
            {error}
          </motion.p>
        )}
      </div>
    </div>
  );
}

