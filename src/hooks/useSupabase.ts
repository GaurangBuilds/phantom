'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useAuthStore, useServerStore, useMessageStore, useDMStore, useVoiceStore, useUIStore, useAppSettingsStore } from '@/store';
import {
  getSupabaseClient,
  subscribeToMessages,
  subscribeToVoiceStates,
  subscribeToPresence,
  trackPresence,
  untrackPresence,
  supabase,
} from '@/lib/supabase';
import type { Message, Channel, VoiceState, VoiceUserState, User, Server, DMChannel, TypingIndicator, PresenceUpdate } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

export function useSupabaseAuth() {
  const { setUser, setSession, setLoading, user, session } = useAuthStore();

  useEffect(() => {
    const client = getSupabaseClient();

    const getInitialSession = async () => {
      const { data: { session } } = await client.auth.getSession();
      setSession(session);
      if (session?.user) {
        const { data: { user: profile } } = await client.auth.getUser();
        if (profile) {
          const metadata = profile.user_metadata as Record<string, any> | undefined;
          setUser({
            id: profile.id,
            username: metadata?.['username'] || profile.email?.split('@')[0] || 'user',
            display_name: metadata?.['display_name'] || null,
            avatar_url: metadata?.['avatar_url'] || metadata?.['avatar'] || null,
            status: 'online',
            custom_status: null,
            created_at: profile.created_at,
            updated_at: profile.updated_at || profile.created_at,
          });
        }
      }
      setLoading(false);
    };

    getInitialSession();

    const { data: { subscription } } = client.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      if (event === 'SIGNED_IN' && session?.user) {
        const { data: { user: profile } } = await client.auth.getUser();
        if (profile) {
          const metadata = profile.user_metadata as Record<string, any> | undefined;
          setUser({
            id: profile.id,
            username: metadata?.['username'] || profile.email?.split('@')[0] || 'user',
            display_name: metadata?.['display_name'] || null,
            avatar_url: metadata?.['avatar_url'] || metadata?.['avatar'] || null,
            status: 'online',
            custom_status: null,
            created_at: profile.created_at,
            updated_at: profile.updated_at || profile.created_at,
          });
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setUser, setSession, setLoading]);

  return { user, session };
}

export function useSupabaseRealtime() {
  const channelsRef = useRef<Map<string, RealtimeChannel>>(new Map());
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);
  const { user } = useAuthStore();
  const { setChannels, addChannel, updateChannel, removeChannel } = useServerStore();
  const { addMessage, updateMessage, deleteMessage, setTypingUsers, addTypingUser, removeTypingUser } = useMessageStore();
  const { updateVoiceState, removeVoiceState, setConnected, setCurrentChannel, clearVoiceState } = useVoiceStore();
  const { addToast } = useUIStore();

  const subscribeToServerChannels = useCallback((serverId: string) => {
    const client = getSupabaseClient();

    const channel = client.channel(`server:${serverId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'channels', filter: `server_id=eq.${serverId}` }, (payload) => {
        if (payload.eventType === 'INSERT') {
          addChannel(serverId, payload.new as Channel);
        } else if (payload.eventType === 'UPDATE') {
          updateChannel(serverId, payload.new['id'], payload.new as Partial<Channel>);
        } else if (payload.eventType === 'DELETE') {
          removeChannel(serverId, payload.old['id']);
        }
      })
      .subscribe();

    channelsRef.current.set(`server:${serverId}`, channel);
  }, [addChannel, updateChannel, removeChannel]);

  const subscribeToChannelMessages = useCallback((channelId: string) => {
    if (channelsRef.current.has(`messages:${channelId}`)) return;

    const channel = subscribeToMessages(
      channelId,
      (payload) => {
        const message = payload.new as Message;
        addMessage(message);
      },
      (payload) => {
        const message = payload.new as Message;
        updateMessage(channelId, message.id, message);
      },
      (payload) => {
        const oldMessage = payload.old as { id: string } | undefined;
        if (oldMessage) deleteMessage(channelId, oldMessage.id);
      }
    );

    channelsRef.current.set(`messages:${channelId}`, channel);
  }, [addMessage, updateMessage, deleteMessage]);

  const subscribeToChannelVoice = useCallback((channelId: string) => {
    if (channelsRef.current.has(`voice:${channelId}`)) return;

    const channel = subscribeToVoiceStates(channelId, (payload) => {
      const voiceState = payload.new as VoiceUserState;
      if (payload.eventType === 'DELETE') {
        const oldUserId = payload.old?.user_id;
        if (oldUserId) removeVoiceState(oldUserId);
      } else {
        updateVoiceState(voiceState.user_id, voiceState);
      }
    });

    channelsRef.current.set(`voice:${channelId}`, channel);
  }, [updateVoiceState, removeVoiceState]);

  const initPresenceChannel = useCallback((): RealtimeChannel | void => {
    if (presenceChannelRef.current || !user) return;

    // Skip presence subscription if Supabase is not available (dev mode)
    const isDev = process.env.NODE_ENV === 'development';
    const supabaseUrl = process.env['NEXT_PUBLIC_SUPABASE_URL'] || '';
    if (isDev && supabaseUrl.includes('localhost')) {
      console.log('[Dev] Skipping presence subscription - Supabase not running');
      return;
    }

    try {
      const channel = subscribeToPresence(
        (userId: string, presence: Record<string, any>) => {
          if (userId !== user.id) {
            addToast({ message: `${presence['username'] ?? 'Someone'} came online`, type: 'info' });
          }
        },
        (userId: string, presence: Record<string, any>) => {
          if (userId !== user.id) {
            addToast({ message: `${presence['username'] ?? 'Someone'} went offline`, type: 'info' });
          }
        },
        (presences: Record<string, Record<string, any>[]>) => {
          // Handle presence sync
        }
      );

      trackPresence(channel, user.id, {
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        status: user.status,
      });

      presenceChannelRef.current = channel;
      return channel;
    } catch (error) {
      console.error('Failed to initialize presence channel:', error);
    }
  }, [user, addToast]);

  const unsubscribeFromChannel = useCallback((channelId: string) => {
    const keysToRemove: string[] = [];
    channelsRef.current.forEach((channel, key) => {
      if (key.includes(channelId)) {
        channel.unsubscribe();
        keysToRemove.push(key);
      }
    });
    keysToRemove.forEach((key) => channelsRef.current.delete(key));
  }, []);

  const unsubscribeFromServer = useCallback((serverId: string) => {
    const key = `server:${serverId}`;
    const channel = channelsRef.current.get(key);
    if (channel) {
      channel.unsubscribe();
      channelsRef.current.delete(key);
    }
  }, []);

  const cleanup = useCallback(() => {
    channelsRef.current.forEach((channel) => channel.unsubscribe());
    channelsRef.current.clear();
    if (presenceChannelRef.current) {
      untrackPresence(presenceChannelRef.current);
      presenceChannelRef.current.unsubscribe();
      presenceChannelRef.current = null;
    }
    clearVoiceState();
  }, [clearVoiceState]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    subscribeToServerChannels,
    subscribeToChannelMessages,
    subscribeToChannelVoice,
    subscribeToPresence: initPresenceChannel,
    unsubscribeFromChannel,
    unsubscribeFromServer,
    cleanup,
  };
}

export function useMessageSubscription(channelId: string | null) {
  const { subscribeToChannelMessages, unsubscribeFromChannel } = useSupabaseRealtime();

  useEffect(() => {
    if (!channelId) return;
    subscribeToChannelMessages(channelId);
    return () => unsubscribeFromChannel(channelId);
  }, [channelId, subscribeToChannelMessages, unsubscribeFromChannel]);
}

export function useVoiceSubscription(channelId: string | null) {
  const { subscribeToChannelVoice, unsubscribeFromChannel, subscribeToPresence } = useSupabaseRealtime();
  const { setCurrentChannel, setConnected } = useVoiceStore();

  useEffect(() => {
    if (!channelId) {
      setCurrentChannel(null);
      setConnected(false);
      return;
    }

    subscribeToChannelVoice(channelId);
    subscribeToPresence();
    setCurrentChannel(channelId);
    setConnected(true);

    return () => {
      unsubscribeFromChannel(channelId);
    };
  }, [channelId, subscribeToChannelVoice, unsubscribeFromChannel, subscribeToPresence, setCurrentChannel, setConnected]);
}

export function useTypingIndicator(channelId: string | null) {
  const { addTypingUser, removeTypingUser, setTypingUsers } = useMessageStore();
  const typingTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const startTyping = useCallback(() => {
    if (!channelId) return;
    const client = getSupabaseClient();
    client.channel(`typing:${channelId}`).send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: client.auth.getUser().then(u => u.data.user?.id) },
    });
  }, [channelId]);

  const stopTyping = useCallback(() => {
    if (!channelId) return;
    const client = getSupabaseClient();
    client.channel(`typing:${channelId}`).send({
      type: 'broadcast',
      event: 'typing-stop',
      payload: { user_id: client.auth.getUser().then(u => u.data.user?.id) },
    });
  }, [channelId]);

  useEffect(() => {
    if (!channelId) return;

    const client = getSupabaseClient();
    const channel = client.channel(`typing:${channelId}`)
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const userId = payload.user_id as string;
        if (userId) {
          addTypingUser(channelId, { user_id: userId, channel_id: channelId, timestamp: Date.now() });
          const existingTimeout = typingTimeoutsRef.current.get(userId);
          if (existingTimeout) clearTimeout(existingTimeout);
          const timeout = setTimeout(() => {
            removeTypingUser(channelId, userId);
            typingTimeoutsRef.current.delete(userId);
          }, 3000);
          typingTimeoutsRef.current.set(userId, timeout);
        }
      })
      .on('broadcast', { event: 'typing-stop' }, ({ payload }) => {
        const userId = payload.user_id as string;
        if (userId) {
          removeTypingUser(channelId, userId);
          const existingTimeout = typingTimeoutsRef.current.get(userId);
          if (existingTimeout) clearTimeout(existingTimeout);
          typingTimeoutsRef.current.delete(userId);
        }
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
      typingTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout));
      typingTimeoutsRef.current.clear();
    };
  }, [channelId, addTypingUser, removeTypingUser]);

  return { startTyping, stopTyping };
}

export function useMediaDevices() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');

  useEffect(() => {
    const updateDevices = async () => {
      try {
        const deviceList = await navigator.mediaDevices.enumerateDevices();
        setDevices(deviceList);
      } catch (e) {
        console.error('Failed to enumerate devices:', e);
      }
    };

    updateDevices();
    navigator.mediaDevices.addEventListener('devicechange', updateDevices);
    return () => navigator.mediaDevices.removeEventListener('devicechange', updateDevices);
  }, []);

  useEffect(() => {
    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((result) => {
      setPermissionState(result.state);
      result.onchange = () => setPermissionState(result.state);
    });
  }, []);

  const requestPermissions = useCallback(async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      setPermissionState('granted');
    } catch (e) {
      setPermissionState('denied');
      throw e;
    }
  }, []);

  const audioInputs = devices.filter((d) => d.kind === 'audioinput');
  const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');
  const videoInputs = devices.filter((d) => d.kind === 'videoinput');

  return { devices, audioInputs, audioOutputs, videoInputs, permissionState, requestPermissions };
}

export function useWebRTC() {
  const { user } = useAuthStore();
  const {
    localStream,
    remoteStreams,
    peerConnections,
    setLocalStream,
    addRemoteStream,
    removeRemoteStream,
    addPeerConnection,
    removePeerConnection,
    selfMute,
    selfDeaf,
    selfVideo,
    setSelfMute,
    setSelfDeaf,
    setSelfVideo,
    setSelfStream,
    selectedInputDevice,
    selectedOutputDevice,
    selectedVideoDevice,
    setSelectedInputDevice,
    setSelectedOutputDevice,
    setSelectedVideoDevice,
  } = useVoiceStore();

  const peerConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  };

  const createPeerConnection = useCallback((targetUserId: string, isInitiator: boolean) => {
    const pc = new RTCPeerConnection(peerConfig);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        // Send ICE candidate via signaling
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      if (stream) addRemoteStream(targetUserId, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        removePeerConnection(targetUserId);
        removeRemoteStream(targetUserId);
      }
    };

    addPeerConnection(targetUserId, pc);
    return pc;
  }, [addPeerConnection, addRemoteStream, removePeerConnection, removeRemoteStream]);

  const startLocalStream = useCallback(async (constraints?: MediaStreamConstraints) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: selectedInputDevice ? { exact: selectedInputDevice } : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: {
          deviceId: selectedVideoDevice ? { exact: selectedVideoDevice } : undefined,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
        ...constraints,
      });
      setLocalStream(stream);
      return stream;
    } catch (e) {
      console.error('Failed to get user media:', e);
      throw e;
    }
  }, [selectedInputDevice, selectedVideoDevice, setLocalStream]);

  const stopLocalStream = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }
  }, [localStream, setLocalStream]);

  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setSelfMute(!selfMute);
    }
  }, [localStream, selfMute, setSelfMute]);

  const toggleDeaf = useCallback(() => {
    setSelfDeaf(!selfDeaf);
  }, [selfDeaf, setSelfDeaf]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setSelfVideo(!selfVideo);
    }
  }, [localStream, selfVideo, setSelfVideo]);

  const switchInputDevice = useCallback(async (deviceId: string) => {
    setSelectedInputDevice(deviceId);
    if (localStream) {
      await stopLocalStream();
      await startLocalStream();
    }
  }, [setSelectedInputDevice, localStream, stopLocalStream, startLocalStream]);

  const switchVideoDevice = useCallback(async (deviceId: string) => {
    setSelectedVideoDevice(deviceId);
    if (localStream) {
      await stopLocalStream();
      await startLocalStream();
    }
  }, [setSelectedVideoDevice, localStream, stopLocalStream, startLocalStream]);

  return {
    localStream,
    remoteStreams,
    peerConnections,
    createPeerConnection,
    startLocalStream,
    stopLocalStream,
    toggleMute,
    toggleDeaf,
    toggleVideo,
    switchInputDevice,
    switchVideoDevice,
    selfMute,
    selfDeaf,
    selfVideo,
  };
}

export function useCacheCleaner() {
  const { pruneCache, clearCache } = useMessageStore();
  const { settings } = useAppSettingsStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (settings.auto_clean_interval > 0) {
      intervalRef.current = setInterval(() => {
        // Clean up old messages from cache
        // This would typically be done by checking message timestamps
      }, settings.auto_clean_interval * 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [settings.auto_clean_interval]);

  const manualClean = useCallback(() => {
    clearCache();
  }, [clearCache]);

  const pruneChannelCache = useCallback((channelId: string) => {
    pruneCache(channelId, settings.cache_limit);
  }, [pruneCache, settings.cache_limit]);

  return { manualClean, pruneChannelCache };
}