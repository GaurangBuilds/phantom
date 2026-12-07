'use client';

import { useEffect, Suspense } from 'react';
import { useAuthStore, useServerStore, useUIStore } from '@/store';
import { useSupabaseAuth, useSupabaseRealtime } from '@/hooks/useSupabase';
import { AppShell } from '@/components/app-shell';
import { LoginPage } from '@/components/auth/LoginPage';

export default function HomePage() {
  const { user, session } = useAuthStore();
  const { servers, currentServerId, setCurrentServer, setCurrentChannel } = useServerStore();
  const { setSidebarOpen, sidebarOpen } = useUIStore();
  const { setUser, setSession, setLoading } = useAuthStore();
  const { subscribeToServerChannels, subscribeToPresence, cleanup } = useSupabaseRealtime();

  useSupabaseAuth();

  useEffect(() => {
    if (user && servers.length > 0 && !currentServerId) {
      const firstServer = servers[0];
      if (!firstServer) return;
      setCurrentServer(firstServer.id);
      subscribeToServerChannels(firstServer.id);
    }
  }, [user, servers, currentServerId, setCurrentServer, setCurrentChannel, subscribeToServerChannels]);

  useEffect(() => {
    if (user) {
      subscribeToPresence();
    }
    return () => cleanup();
  }, [user, subscribeToPresence, cleanup]);

  if (!user) {
    return <LoginPage />;
  }

  return <AppShell />;
}