'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Volume2, VolumeX, Video, VideoOff, Monitor, Share2,
  ChevronUp, ChevronDown, Settings, Layout, Users, X, Settings2,
  Headphones, Speaker, Wifi, WifiOff, AlertTriangle, Maximize2
} from 'lucide-react';
import { useVoiceStore, useUIStore, useAuthStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { VoiceSettings } from './VoiceSettings';
import { VoiceUserList } from './VoiceUserList';
import { ScreenSharePreview } from './ScreenSharePreview';

export function VoicePanel() {
  const {
    connected,
    currentChannelId,
    localStream,
    remoteStreams,
    selfMute,
    selfDeaf,
    selfVideo,
    selfStream,
    inputVolume,
    outputVolume,
    selectedInputDevice,
    selectedOutputDevice,
    selectedVideoDevice,
    toggleMute,
    toggleDeaf,
    toggleVideo,
    toggleScreenShare,
    setSelfMute,
    setSelfDeaf,
    setSelfVideo,
    setSelfStream,
    setSelectedInputDevice,
    setSelectedOutputDevice,
    setSelectedVideoDevice,
    setInputVolume,
    setOutputVolume,
    voiceStates,
    audioInputs,
    audioOutputs,
    videoInputs,
    startLocalStream,
    stopLocalStream,
  } = useVoiceStore();

  const { setRightSidebarOpen } = useUIStore();
  const { user } = useAuthStore();
  const [showSettings, setShowSettings] = useState(false);
  const [showUserList, setShowUserList] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<'good' | 'poor' | 'disconnected'>('good');
  const [voiceActivity, setVoiceActivity] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);

  // Voice activity detection
  useEffect(() => {
    if (!localStream) return;

    const setupVoiceDetection = async () => {
      try {
        audioContextRef.current = new AudioContext();
        const source = audioContextRef.current.createMediaStreamSource(localStream);
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        source.connect(analyserRef.current);

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const detectActivity = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i] ?? 0;
          }
          const average = sum / bufferLength;
          const normalized = Math.min(average / 128, 1);
          setVoiceActivity(normalized);
          animationRef.current = requestAnimationFrame(detectActivity);
        };

        detectActivity();
      } catch (err) {
        console.error('Voice activity detection setup failed:', err);
      }
    };

    setupVoiceDetection();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, [localStream]);

  // Connection quality monitoring
  useEffect(() => {
    if (!connected) {
      setConnectionQuality('disconnected');
      return;
    }
    // Simulate connection quality check
    const interval = setInterval(() => {
      setConnectionQuality(Math.random() > 0.9 ? 'poor' : 'good');
    }, 5000);
    return () => clearInterval(interval);
  }, [connected]);

  return (
    <>
      <VoiceSettings
        onClose={() => setShowSettings(false)}
      />

      <VoiceUserList
        isOpen={showUserList}
        onClose={() => setShowUserList(false)}
        voiceStates={voiceStates}
        currentChannelId={currentChannelId}
        localUserId={useAuthStore.getState().user?.id ?? null}
      />

      <ScreenSharePreview
        stream={localStream}
        onStop={() => toggleScreenShare()}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-base)] border-t border-[var(--border-subtle)]"
      >
        <div className="max-w-6xl mx-auto p-3">
          <div className="flex items-center justify-between gap-4">
            {/* Connection Status */}
            <Tooltip content={`Connection: ${connectionQuality}`} position="top">
              <div className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl transition-all',
                'bg-[var(--bg-elevated)] border border-[var(--border-default)]',
                connectionQuality === 'good' && 'border-[var(--status-online)]/30',
                connectionQuality === 'poor' && 'border-[var(--warning)]/30',
                connectionQuality === 'disconnected' && 'border-[var(--danger)]/30'
              )}>
                <span className={cn(
                  'w-2 h-2 rounded-full',
                  connectionQuality === 'good' && 'bg-[var(--status-online)]',
                  connectionQuality === 'poor' && 'bg-[var(--warning)]',
                  connectionQuality === 'disconnected' && 'bg-[var(--danger)]'
                )} />
                <span className="text-xs font-medium text-[var(--text-secondary)] capitalize">
                  {connectionQuality}
                </span>
              </div>
            </Tooltip>

            {/* Voice Activity Indicator */}
            <Tooltip content={selfMute ? 'Muted' : `Voice activity: ${Math.round(voiceActivity * 100)}%`} position="top">
              <motion.div
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-xl',
                  'bg-[var(--bg-elevated)] border border-[var(--border-default)]',
                  selfMute && 'opacity-50'
                )}
                animate={{ scale: 1 + voiceActivity * 0.1 }}
                transition={{ duration: 50 }}
              >
                <div className="relative w-24 h-6">
                  <div className="absolute inset-0 bg-[var(--bg-base)] rounded-full overflow-hidden">
                    <motion.div
                      className={cn(
                        'h-full rounded-full transition-all duration-50 ease-out',
                        selfMute ? 'bg-[var(--danger)]/50' : 'bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]'
                      )}
                      animate={{ width: `${voiceActivity * 100}%` }}
                      transition={{ duration: 50, ease: 'easeOut' }}
                    />
                  </div>
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)] w-10 text-right">
                  {Math.round(voiceActivity * 100)}%
                </span>
              </motion.div>
            </Tooltip>

            {/* Main Controls */}
            <div className="flex items-center gap-1">
              {/* Deafen */}
              <Tooltip content={selfDeaf ? 'Undeafen (Ctrl+Shift+D)' : 'Deafen (Ctrl+Shift+D)'} position="top">
                <motion.button
                  className={cn(
                    'p-2.5 rounded-xl transition-all duration-200',
                    selfDeaf
                      ? 'bg-[var(--danger)]/20 text-[var(--danger)] border border-[var(--danger)]/30'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  )}
                  onClick={toggleDeaf}
                  whileTap={{ scale: 0.9 }}
                  aria-label={selfDeaf ? 'Undeafen' : 'Deafen'}
                >
                  <Headphones className={cn('w-5 h-5', selfDeaf && 'text-[var(--danger)]')} />
                </motion.button>
              </Tooltip>

              {/* Mute */}
              <Tooltip content={selfMute ? 'Unmute (Ctrl+Shift+M)' : 'Mute (Ctrl+Shift+M)'} position="top">
                <motion.button
                  className={cn(
                    'p-2.5 rounded-xl transition-all duration-200',
                    selfMute
                      ? 'bg-[var(--danger)]/20 text-[var(--danger)] border border-[var(--danger)]/30'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  )}
                  onClick={toggleMute}
                  whileTap={{ scale: 0.9 }}
                  aria-label={selfMute ? 'Unmute' : 'Mute'}
                >
                  <motion.span
                    animate={{ scale: selfMute ? 1.1 : 1 }}
                    transition={{ duration: 150 }}
                  >
                    {selfMute ? <MicOff className="w-5 h-5 text-[var(--danger)]" /> : <Mic className="w-5 h-5" />}
                  </motion.span>
                </motion.button>
              </Tooltip>

              {/* Video */}
              <Tooltip content={selfVideo ? 'Stop Video (Ctrl+Shift+V)' : 'Start Video (Ctrl+Shift+V)'} position="top">
                <motion.button
                  className={cn(
                    'p-2.5 rounded-xl transition-all duration-200',
                    selfVideo
                      ? 'bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  )}
                  onClick={toggleVideo}
                  whileTap={{ scale: 0.9 }}
                  aria-label={selfVideo ? 'Stop Video' : 'Start Video'}
                >
                  <motion.span
                    animate={{ scale: selfVideo ? 1.1 : 1 }}
                    transition={{ duration: 150 }}
                  >
                    {selfVideo ? <Video className="w-5 h-5 text-[var(--accent-primary)]" /> : <VideoOff className="w-5 h-5" />}
                  </motion.span>
                </motion.button>
              </Tooltip>

              {/* Screen Share */}
              <Tooltip content={selfStream ? 'Stop Sharing (Ctrl+Shift+S)' : 'Share Screen (Ctrl+Shift+S)'} position="top">
                <motion.button
                  className={cn(
                    'p-2.5 rounded-xl transition-all duration-200',
                    selfStream
                      ? 'bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)] border border-[var(--accent-secondary)]/30'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  )}
                  onClick={toggleScreenShare}
                  whileTap={{ scale: 0.9 }}
                  aria-label={selfStream ? 'Stop Sharing' : 'Share Screen'}
                >
                  <motion.span
                    animate={{ scale: selfStream ? 1.1 : 1, rotate: selfStream ? 5 : 0 }}
                    transition={{ duration: 150 }}
                  >
                    {selfStream ? <Monitor className="w-5 h-5 text-[var(--accent-secondary)]" /> : <Monitor className="w-5 h-5" />}
                  </motion.span>
                </motion.button>
              </Tooltip>

              {/* Disconnect */}
              <Tooltip content="Disconnect (Ctrl+Shift+D)" position="top">
                <motion.button
                  className="p-2.5 rounded-xl text-[var(--text-muted)] hover:bg-[var(--danger)]/10 hover:text-[var(--danger)] border border-[var(--border-default)] hover:border-[var(--danger)]/30 transition-all duration-200"
                  onClick={() => { stopLocalStream(); setSelfDeaf(true); }}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Disconnect"
                >
                  <WifiOff className="w-5 h-5" />
                </motion.button>
              </Tooltip>
            </div>

            {/* Right side controls */}
            <div className="flex items-center gap-1 ml-auto">
              {/* User Limit / Video Layout */}
              <Tooltip content="Video Layout" position="top">
                <button className="p-2.5 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors">
                  <Layout className="w-5 h-5" />
                </button>
              </Tooltip>

              {/* Voice Settings */}
              <Tooltip content="Voice & Video Settings (Ctrl+Shift+,)" position="top">
                <motion.button
                  className="p-2.5 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors"
                  onClick={() => setShowSettings(true)}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Voice Settings"
                >
                  <Settings2 className="w-5 h-5" />
                </motion.button>
              </Tooltip>

              {/* Toggle User List */}
              <Tooltip content={showUserList ? 'Hide Participants' : 'Show Participants'} position="top">
                <motion.button
                  className={cn(
                    'p-2.5 rounded-xl transition-colors',
                    showUserList
                      ? 'bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  )}
                  onClick={() => setShowUserList(!showUserList)}
                  whileTap={{ scale: 0.9 }}
                  aria-label={showUserList ? 'Hide Participants' : 'Show Participants'}
                >
                  <Users className={cn('w-5 h-5')} />
                </motion.button>
              </Tooltip>

              {/* Popout Voice Panel */}
              <Tooltip content="Popout Voice Panel" position="top">
                <button className="p-2.5 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors">
                  <Maximize2 className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Input/Output Volume Indicators */}
        <motion.div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 flex items-center gap-4 px-4 pb-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          <Tooltip content={`Input Volume: ${Math.round(inputVolume * 100)}%`} position="top">
            <div className="flex items-center gap-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl p-2">
              <Mic className="w-4 h-4 text-[var(--text-muted)]" />
              <div className="relative w-32 h-2">
                <div className="absolute inset-0 bg-[var(--bg-base)] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] rounded-full"
                    animate={{ width: `${inputVolume * 100}%` }}
                    transition={{ duration: 100, ease: 'easeOut' }}
                  />
                </div>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)] w-10 text-right">
                {Math.round(inputVolume * 100)}%
              </span>
            </div>
          </Tooltip>

          <Tooltip content={`Output Volume: ${Math.round(outputVolume * 100)}%`} position="top">
            <div className="flex items-center gap-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl p-2">
              <Volume2 className="w-4 h-4 text-[var(--text-muted)]" />
              <div className="relative w-32 h-2">
                <div className="absolute inset-0 bg-[var(--bg-base)] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[var(--accent-secondary)] to-[var(--accent-primary)] rounded-full"
                    animate={{ width: `${outputVolume * 100}%` }}
                    transition={{ duration: 100, ease: 'easeOut' }}
                  />
                </div>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)] w-10 text-right">
                {Math.round(outputVolume * 100)}%
              </span>
            </div>
          </Tooltip>
        </motion.div>
      </motion.div>
    </>
  );
}