# Phantom - Lightweight Discord Alternative

A minimal, performant Discord clone optimized for low-end PCs with in-game overlay support. Built with Next.js 15, React 19, Tauri v2, and Supabase.

## Features

### Core Messaging
- Real-time messaging with Supabase Realtime (<50ms latency)
- Markdown support (bold, italic, code, spoilers, quotes)
- Message threading & replies
- Reactions (Unicode + custom emojis)
- Mentions (@user, @role, @here, @everyone)
- Message search with filters
- Pinned messages

### Servers & Channels
- Create/join servers with invite codes
- Text, voice, announcement, and forum channels
- Channel categories with drag-and-drop reordering
- Role-based permissions
- Server customization (icon, banner, description)

### Voice & Video
- P2P WebRTC mesh (up to 10 participants)
- Push-to-talk / Voice activity detection
- Noise suppression (RNNoise WASM)
- Echo cancellation
- Screen sharing (window/monitor)
- Audio/video device selection
- Input volume visualizer

### In-Game Overlay (Unique Feature)
- Global hotkey toggle (Ctrl+Shift+\`)
- Always-on-top voice widget showing who's speaking
- Text message previews
- Minimizable to corner dot
- Click-through mode for games
- Per-game overlay profiles
- Hardware accelerated rendering

### Performance Optimized
- **Idle RAM**: <150 MB
- **Voice call RAM**: <250 MB
- **Idle CPU**: <1%
- **Voice call CPU**: <5%
- **Bundle size**: <500 KB gzipped
- **Cold start**: <2 seconds
- LRU message cache with auto-cleanup
- Bandwidth saver mode

### Luxury UI/UX
- Custom design system (no Tailwind defaults)
- Warm dark/light themes with CSS variables
- Spring physics animations (Framer Motion)
- Glassmorphism with purposeful depth
- Geist variable font family
- Reduced motion support
- Full keyboard navigation
- WCAG AA accessibility

### Distribution
- Single `.exe` installer (NSIS, ~30 MB)
- Auto-start with Windows
- Delta updates via GitHub Releases
- Signed releases with Ed25519 verification
- Silent background update checks

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) + React 19 |
| Desktop | Tauri v2 (Rust + WebView2) |
| Database | Supabase Local (PostgreSQL) |
| Real-time | Supabase Realtime (WebSocket) |
| Voice/Video | WebRTC (simple-peer) |
| State | Zustand + TanStack Query |
| Styling | CSS Variables + Framer Motion |
| Icons | Lucide React |
| Emoji | Twemoji |
| Build | npm + Cargo |

## Quick Start

### Prerequisites
- Node.js 20+
- Rust 1.75+
- Docker & Docker Compose
- Windows 10/11 (for .exe build)

### Development

```bash
# Clone and install
git clone https://github.com/phantom-discord/phantom.git
cd phantom
npm install

# Start Supabase Local
npm run supabase:start

# Run database migrations
# (Supabase Studio at http://localhost:54323)

# Start development servers
npm run dev          # Next.js on http://localhost:3000
npm run tauri:dev    # Tauri desktop app
```

### Production Build

```bash
# Build Next.js static export
npm run build

# Build Tauri installer
npm run tauri:build

# Output: src-tauri/target/release/bundle/nsis/Phantom_0.1.0_x64-setup.exe
```

## Project Structure

```
phantom/
├── src/
│   ├── app/                    # Next.js App Router pages
│   ├── components/             # React components
│   │   ├── app-shell/         # Main layout components
│   │   ├── channel/           # Channel list & items
│   │   ├── emoji/             # Emoji picker
│   │   ├── message/           # Chat area, messages, input
│   │   ├── overlay/           # In-game overlay
│   │   ├── server/            # Server list & modals
│   │   ├── ui/                # Reusable UI primitives
│   │   └── voice/             # Voice panel & settings
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Supabase client & utilities
│   ├── store/                 # Zustand stores
│   ├── styles/                # Global CSS & design tokens
│   ├── types/                 # TypeScript definitions
│   └── utils/                 # Helper functions
├── src-tauri/                 # Tauri Rust backend
│   ├── src/
│   │   └── main.rs           # Main entry point
│   ├── Cargo.toml
│   └── tauri.conf.json
├── supabase/
│   ├── functions/            # Edge Functions (Deno)
│   ├── migrations/           # Database migrations
│   ├── kong.yml              # API Gateway config
│   └── docker-compose.yml    # Local Supabase stack
├── .github/workflows/        # CI/CD pipelines
└── package.json
```

## Configuration

### Environment Variables
Copy `.env.example` to `.env.local` and configure:

```bash
# Required for Supabase Local
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Optional: Push notifications
VAPID_PUBLIC_KEY=your-vapid-key
VAPID_PRIVATE_KEY=your-vapid-key
```

### Supabase Local Services
- **Studio**: http://localhost:54323
- **API**: http://localhost:54321
- **Database**: postgresql://postgres:postgres@localhost:5432/postgres

### Keybinds (Customizable)
| Action | Default |
|--------|---------|
| Toggle Overlay | Ctrl+Shift+\` |
| Mute Microphone | Ctrl+Shift+M |
| Deafen | Ctrl+Shift+D |
| Toggle Video | Ctrl+Shift+V |
| Screen Share | Ctrl+Shift+S |
| Command Palette | Ctrl+K |
| Search | Ctrl+/ |

## Performance Targets

| Metric | Target |
|--------|--------|
| Initial Bundle (gz) | < 500 KB |
| First Contentful Paint | < 800 ms |
| Time to Interactive | < 1.5 s |
| WebSocket Latency | < 20 ms |
| Message Send → Receive | < 50 ms |
| Voice Call Connect | < 2 s |
| RAM (idle) | < 150 MB |
| RAM (voice call) | < 250 MB |
| CPU (idle) | < 1% |
| CPU (voice call) | < 5% |
| Installer Size | < 30 MB |

## Testing

```bash
# Unit tests
npm run test

# E2E tests (Playwright)
npm run test:e2e

# Visual regression (Storybook + Chromatic)
npm run storybook:build
npx chromatic
```

## Deployment

### GitHub Releases (Auto-updater)
1. Push tag: `git tag v0.1.0 && git push origin v0.1.0`
2. CI builds installers for Windows/macOS/Linux
3. Creates GitHub Release with assets
4. Users auto-prompted on next launch

### Manual Distribution
```bash
npm run tauri:build
# Find installer in src-tauri/target/release/bundle/
```

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [Supabase](https://supabase.com) for backend infrastructure
- [Tauri](https://tauri.app) for lightweight desktop framework
- [Framer Motion](https://framer.com/motion) for animations
- [Twemoji](https://github.com/twitter/twemoji) for emoji support
- [Lucide](https://lucide.dev) for beautiful icons
- [Geist](https://vercel.com/font) by Vercel for typography

---

**Phantom** - Because your RAM deserves better. 👻