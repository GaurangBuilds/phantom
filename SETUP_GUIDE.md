# Phantom - Supabase Cloud Setup Guide

This guide will help you deploy Phantom to run 100% on Supabase cloud with **zero local backend processes**.

## Prerequisites

- [Supabase Account](https://supabase.com) (free tier works)
- Node.js 20+ installed
- Git

---

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **"New Project"**
3. Choose your organization
4. Enter project name: `phantom-discord`
5. Set a secure database password (save it!)
6. Choose region closest to you
7. Click **"Create new project"**
8. Wait 2-3 minutes for provisioning

---

## Step 2: Run Database Schema

1. In your Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click **"New Query"**
3. Copy the **entire contents** of `supabase_schema.sql` from this project
4. Paste into the SQL Editor
5. Click **"Run"** (or press Ctrl+Enter)

This creates:
- All tables (profiles, servers, channels, messages, DMs, voice, etc.)
- Row Level Security (RLS) policies
- Realtime subscriptions enabled
- Helper functions for common queries
- Storage bucket setup instructions

---

## Step 3: Create Storage Buckets

Go to **Storage** in Supabase dashboard and create these buckets:

| Bucket Name | Public | File Size Limit | Allowed MIME Types |
|-------------|--------|-----------------|-------------------|
| `avatars` | ✅ Yes | 5 MB | image/jpeg, image/png, image/gif, image/webp |
| `attachments` | ✅ Yes | 50 MB | image/*, video/mp4, video/webm, audio/*, application/pdf, application/zip |
| `emojis` | ✅ Yes | 1 MB | image/gif, image/png, image/webp |
| `server-icons` | ✅ Yes | 5 MB | image/jpeg, image/png, image/gif, image/webp |
| `server-banners` | ✅ Yes | 10 MB | image/jpeg, image/png, image/gif, image/webp |

**After creating each bucket**, go to **Policies** tab and add:

**For `avatars` bucket:**
```sql
-- Public read
CREATE POLICY "Public avatars" ON storage.objects
FOR SELECT USING (bucket_id = 'avatars');

-- Authenticated upload
CREATE POLICY "Authenticated upload avatars" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

-- Users can update own avatars
CREATE POLICY "Users update own avatars" ON storage.objects
FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid() = (storage.foldername(name))[1]::uuid);
```

**For `attachments` bucket:**
```sql
-- Public read
CREATE POLICY "Public attachments" ON storage.objects
FOR SELECT USING (bucket_id = 'attachments');

-- Authenticated upload
CREATE POLICY "Authenticated upload attachments" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'attachments' AND auth.role() = 'authenticated');

-- Users can update own attachments
CREATE POLICY "Users update own attachments" ON storage.objects
FOR UPDATE USING (bucket_id = 'attachments' AND auth.uid() = (storage.foldername(name))[1]::uuid);
```

---

## Step 4: Configure Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. In Supabase dashboard, go to **Settings → API**
3. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

4. Edit `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

---

## Step 5: Install Dependencies & Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`

---

## Step 6: (Optional) Deploy Edge Functions

For WebRTC signaling and push notifications, deploy these Edge Functions:

### 1. WebRTC Signaling
Go to **Edge Functions** → **Create Function** → `webrtc-signaling`

```typescript
// supabase/functions/webrtc-signaling/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  const { action, channel_id, payload } = await req.json()
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!
  )

  if (action === 'signal') {
    // Broadcast WebRTC signal to channel members
    const { data, error } = await supabase.channel(`webrtc:${channel_id}`).send({
      type: 'broadcast',
      event: 'signal',
      payload
    })
    return new Response(JSON.stringify({ success: !error }), { headers: { 'Content-Type': 'application/json' } })
  }

  return new Response('Not found', { status: 404 })
})
```

### 2. Push Notifications
```typescript
// supabase/functions/push-notifications/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  const { user_id, title, body, data } = await req.json()
  // Implement Web Push / Native Push (APNs/FCM)
  return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } })
})
```

Deploy with:
```bash
supabase functions deploy webrtc-signaling
supabase functions deploy push-notifications
```

---

## Step 7: Generate TypeScript Types (Optional)

After schema is applied, generate TypeScript types:

```bash
# Install Supabase CLI if not installed
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Generate types
supabase gen types typescript --local > src/types/database.ts
```

---

## Architecture Summary

| Component | Before (Local) | After (Supabase Cloud) |
|-----------|----------------|------------------------|
| **Database** | SQLite + Tauri SQL | PostgreSQL (Supabase) |
| **Auth** | Local JWT | Supabase Auth (Email, OAuth, Passkeys) |
| **Realtime** | Local WebSocket (Tauri) | Supabase Realtime (Postgres Changes + Presence) |
| **Storage** | Local filesystem | Supabase Storage (S3-compatible) |
| **Voice/Video** | Local WebSocket + WebRTC | WebRTC + Supabase Signaling (Edge Function) |
| **Push Notifications** | Tauri native | Web Push + Edge Function |
| **File Uploads** | Local | Supabase Storage |

---

## Production Deployment

### Vercel (Recommended)
```bash
npm install -g vercel
vercel
# Add environment variables in Vercel dashboard
```

### Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod
# Add environment variables in Netlify dashboard
```

### Docker (Self-hosted)
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Troubleshooting

### "Failed to fetch" / CORS errors
- Ensure `VITE_SUPABASE_URL` is correct
- Check Supabase project is not paused
- Verify anon key is correct

### Realtime not working
- Check tables are added to `supabase_realtime` publication
- Verify RLS policies allow SELECT for authenticated users
- Check browser console for WebSocket connection errors

### Auth not persisting
- Check `persistSession: true` in supabase client config
- Ensure cookies/localStorage not blocked

### Voice/Video not connecting
- Deploy `webrtc-signaling` Edge Function
- Check STUN/TURN servers are reachable
- Verify browser permissions for microphone/camera

---

## File Structure After Migration

```
phantom-discord/
├── .env.example          # Environment template
├── .env.local            # Your local config (gitignored)
├── supabase_schema.sql   # Complete database schema
├── SETUP_GUIDE.md        # This file
├── package.json          # Clean dependencies (no Tauri)
├── next.config.js        # Next.js config
├── src/
│   ├── app/              # Next.js App Router pages
│   ├── components/       # React components
│   ├── hooks/            # Custom hooks (useSupabase, etc.)
│   ├── lib/              # Supabase client
│   ├── store/            # Zustand state management
│   ├── types/            # TypeScript types
│   └── styles/           # CSS
└── public/               # Static assets
```

---

## Quick Commands Reference

```bash
# Development
npm run dev              # Start dev server
npm run build            # Production build
npm run start            # Start production server
npm run lint             # Lint code
npm run type-check       # TypeScript check
npm run test             # Run tests

# Database
npm run db:schema        # Copy schema to clipboard
npm run db:types         # Generate TypeScript types

# Supabase (requires CLI)
supabase db push         # Push local migrations
supabase db reset        # Reset local DB
supabase functions deploy # Deploy Edge Functions
```

---

## Support

- **Supabase Docs**: https://supabase.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **Phantom Issues**: GitHub Issues

Your app now runs **100% on Supabase cloud** - no local backend, no Docker, no Tauri processes consuming your RAM/CPU! 🚀