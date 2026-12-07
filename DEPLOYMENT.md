# Phantom Deployment Guide

## Overview

This guide covers deploying Phantom for development, testing, and production distribution.

## Development Setup

### Prerequisites

- **Node.js** 20+
- **Rust** 1.75+ (stable)
- **Docker & Docker Compose**
- **Windows 10/11** (for .exe builds)
- **Git**

### Initial Setup

```bash
# Clone repository
git clone https://github.com/phantom-discord/phantom.git
cd phantom

# Install dependencies
npm install

# Install Rust dependencies
cd src-tauri && cargo build && cd ..

# Start Supabase Local
npm run supabase:start

# Wait for services to be ready (check Studio at http://localhost:54323)

# Run database migrations
# In Supabase Studio SQL Editor, run the migration from supabase/migrations/

# Start development servers
npm run dev          # Next.js on http://localhost:3000
npm run tauri:dev    # Tauri desktop app
```

### Verify Installation

1. Open http://localhost:3000 - should show Phantom landing page
2. Tauri app should open - sign up/create account
3. Create a server, channel, send messages
4. Join voice channel - test audio
4. Press `Ctrl+Shift+\`` - overlay should appear

## Supabase Local Services

| Service | URL | Purpose |
|---------|-----|---------|
| Studio | http://localhost:54323 | Database management UI |
| API Gateway | http://localhost:54321 | REST & Realtime API |
| Database | postgresql://postgres:postgres@localhost:5432/postgres | Direct DB access |
| Auth | http://localhost:54321/auth/v1 | Authentication |
| Storage | http://localhost:54321/storage/v1 | File storage |
| Functions | http://localhost:54321/functions/v1 | Edge Functions |
| Realtime | ws://localhost:54321/realtime/v1 | WebSocket |

## Production Build

### Windows (.exe Installer)

```bash
# Build Next.js static export
npm run build

# Build Tauri installer
npm run tauri:build

# Output location:
# src-tauri/target/release/bundle/nsis/Phantom_0.1.0_x64-setup.exe
# src-tauri/target/release/bundle/msi/Phantom_0.1.0_x64.msi
```

### macOS (.dmg)

```bash
# On macOS or via GitHub Actions
npm run tauri:build

# Output:
# src-tauri/target/release/bundle/dmg/Phantom_0.1.0_aarch64.dmg
# src-tauri/target/release/bundle/macos/Phantom.app
```

### Linux (.AppImage, .deb)

```bash
# On Linux or via GitHub Actions
npm run tauri:build

# Output:
# src-tauri/target/release/bundle/appimage/Phantom_0.1.0_amd64.AppImage
# src-tauri/target/release/bundle/deb/Phantom_0.1.0_amd64.deb
```

## Auto-Updater Configuration

### GitHub Releases Setup

1. Create GitHub repository
2. Add secrets to repository settings:
   - `TAURI_PRIVATE_KEY` - Ed25519 private key
   - `TAURI_KEY_PASSWORD` - Key password (if encrypted)
   - `GITHUB_TOKEN` - Auto-provided by Actions

3. Generate signing keys:
```bash
# Generate Ed25519 key pair
ssh-keygen -t ed25519 -f tauri-key -C "phantom-updater"
# Public key goes in tauri.conf.json plugins.updater.pubkey
# Private key goes in GitHub Secrets as TAURI_PRIVATE_KEY
```

4. Configure `tauri.conf.json`:
```json
{
  "plugins": {
    "updater": {
      "active": true,
      "endpoints": ["https://github.com/phantom-discord/phantom/releases/latest/download/latest.json"],
      "dialog": true,
      "pubkey": "YOUR_PUBLIC_KEY_HERE"
    }
  }
}
```

### Release Process

1. Update version in `package.json` and `src-tauri/Cargo.toml`
2. Create and push tag:
```bash
git tag v0.1.0
git push origin v0.1.0
```
3. GitHub Actions will:
   - Build for Windows, macOS, Linux
   - Create GitHub Release with assets
   - Generate `latest.json` for auto-updater

### Manual Release

```bash
# Build all platforms (requires cross-compilation setup)
npm run tauri:build

# Create GitHub Release manually
# Upload all installer assets
# Update latest.json with new version info
```

## Docker Deployment

### Production Docker Image

```dockerfile
# Dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
# Build
docker build -t phantom-discord .

# Run
docker run -d \
  -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
  phantom-discord
```

### Docker Compose (Production)

```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
      - NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:3000"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Supabase would be external in production
```

## Supabase Production Setup

### Project Creation

1. Create project at https://supabase.com/dashboard
2. Note project URL and anon key
3. Run migrations in SQL Editor
4. Configure Edge Functions
5. Set up Storage buckets
6. Configure Auth providers

### Required Configuration

```sql
-- Enable Realtime for tables
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE voice_states;
ALTER PUBLICATION supabase_realtime ADD TABLE channels;
ALTER PUBLICATION supabase_realtime ADD TABLE server_members;
ALTER PUBLICATION supabase_realtime ADD TABLE reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
```

### Edge Functions Deployment

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref YOUR_PROJECT_REF

# Deploy functions
supabase functions deploy webrtc-signaling
supabase functions deploy push-notifications
supabase functions deploy image-optimize
supabase functions deploy emoji-proxy
```

### Environment Variables (Production)

```env
# .env.production
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-production-anon-key
TAURI_UPDATE_ENDPOINT=https://github.com/phantom-discord/phantom/releases/latest/download/latest.json
VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
```

## CI/CD Pipeline

### GitHub Actions Workflow

The `.github/workflows/ci.yml` handles:
- Linting & TypeScript checking
- Unit tests (Vitest)
- E2E tests (Playwright)
- Tauri builds for all platforms
- Release creation on tag push

### Required Secrets

| Secret | Description |
|--------|-------------|
| `TAURI_PRIVATE_KEY` | Ed25519 private key for signing |
| `TAURI_KEY_PASSWORD` | Key password (if encrypted) |
| `NEXT_PUBLIC_SUPABASE_URL` | Production Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production anon key |
| `SUPABASE_ANON_KEY` | For test environment |
| `SUPABASE_SERVICE_ROLE_KEY` | For test environment |

## Distribution

### Windows Distribution

1. **NSIS Installer** (recommended):
   - Single `.exe` file
   - Per-user or system-wide install
   - Auto-start registration
   - Uninstaller included
   - Delta updates supported

2. **MSI Installer**:
   - Windows Installer format
   - Group Policy deployment
   - Better for enterprise

### macOS Distribution

1. **DMG** (recommended):
   - Drag-to-install
   - Code-signed (requires Apple Developer account)
   - Notarization for Gatekeeper

2. **App Bundle**:
   - Direct .app distribution
   - Manual code signing required

### Linux Distribution

1. **AppImage** (recommended):
   - Universal binary
   - Runs on any distribution
   - No installation required

2. **Debian/RPM**:
   - Native package managers
   - System integration

### Web Distribution (PWA)

```bash
# Build PWA
npm run build

# Deploy to Vercel/Netlify
# Configure manifest.json and service worker
```

## Post-Deployment

### Monitoring

1. **Error Tracking**: Configure Sentry
```bash
npm install @sentry/nextjs
```

2. **Analytics**: Add privacy-friendly analytics
3. **Performance**: Monitor Core Web Vitals

### User Support

1. **Documentation**: Host at docs.phantom-discord.com
2. **Discord Server**: Community support
3. **GitHub Issues**: Bug reports
4. **Email**: support@phantom-discord.com

### Updates

1. **Automatic**: Tauri updater checks every 4 hours
2. **Manual**: Users can check in Settings
3. **Critical**: Force update via version minimum

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| Supabase connection failed | Check Docker containers running, ports 54321-54323 free |
| Tauri build fails | Update Rust, install WebView2 (Windows) |
| WebRTC not working | Check STUN/TURN configuration, firewall |
| Overlay not showing | Run as administrator, check antivirus |
| Auto-updater fails | Verify GitHub Release assets, signature |

### Logs

```bash
# Next.js logs
npm run dev

# Tauri logs (development)
npm run tauri:dev

# Tauri logs (production)
# Windows: %APPDATA%\Phantom\logs\
# macOS: ~/Library/Logs/Phantom/
# Linux: ~/.local/share/Phantom/logs/
```

## Security Checklist

- [ ] Ed25519 keys generated and secured
- [ ] Supabase RLS policies enabled
- [ ] HTTPS enforced in production
- [ ] CSP headers configured
- [ ] Rate limiting enabled
- [ ] Secrets in environment variables only
- [ ] Regular dependency updates
- [ ] Security audit scheduled

## Rollback Procedure

1. **GitHub Releases**: Keep previous version assets
2. **Database**: Supabase point-in-time recovery
3. **Config**: Version-controlled in repository
4. **Communicate**: Notify users of rollback

---

For questions, open an issue at https://github.com/phantom-discord/phantom/issues