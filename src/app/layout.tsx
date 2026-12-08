import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from './providers';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  weight: ['200', '700'],
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  weight: ['200', '700'],
});

export const metadata: Metadata = {
  title: 'Phantom - Lightweight Discord Alternative',
  description: 'A minimal, performant Discord clone with in-game overlay for low-end PCs',
  keywords: ['discord', 'chat', 'voice', 'video', 'overlay', 'gaming', 'lightweight'],
  authors: [{ name: 'Phantom Team' }],
  creator: 'Phantom Team',
  publisher: 'Phantom Team',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://phantom-discord.github.io',
    title: 'Phantom - Lightweight Discord Alternative',
    description: 'A minimal, performant Discord clone with in-game overlay for low-end PCs',
    siteName: 'Phantom',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Phantom - Lightweight Discord Alternative',
    description: 'A minimal, performant Discord clone with in-game overlay for low-end PCs',
  },
  icons: {
    icon: '/icons/icon.ico',
    shortcut: '/icons/icon.ico',
    apple: '/icons/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#0d0d12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://twemoji.maxcdn.com" />
      </head>
      <body className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] antialiased">
        <ErrorBoundary>
          <Providers>{children}</Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}