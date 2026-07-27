# Quran Tadabbur

A Next.js 14 app for deep Quranic reflection — word-by-word study, personal journaling, community sharing, prayer tracking, and Quran reading progress.

---

## ⚠️ Security Notice

All API keys visible in earlier development logs have been **rotated**. The values in any previous conversations or screenshots are no longer valid.

**Rules for contributors:**
- Never commit `.env`, `.env.local`, or any file containing real credentials
- Never hardcode API keys, tokens, or secrets as string literals anywhere in the codebase
- `ANTHROPIC_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are **server-only** — they must never appear in client components or carry the `NEXT_PUBLIC_` prefix
- All Supabase tables have Row Level Security (RLS) enabled

---

## Getting Started

### 1. Environment variables

```bash
cp .env.example .env.local
```

Fill in your values — see `.env.example` for the full list.

### 2. Supabase setup

Run the migration files in order from `supabase/migrations/` in your Supabase SQL Editor.

### 3. Run development server

```bash
cd quran-tadabbur
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

---

## Environment Variables

| Variable | Public? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ Yes (RLS enforced) | Browser Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ Server only | Admin DB access in API routes |
| `ANTHROPIC_API_KEY` | ❌ Server only | Claude AI features |
| `NEXT_PUBLIC_APP_URL` | ✅ Yes | OAuth redirects and OG tags |

---

## Tech Stack

- **Framework:** Next.js 14 App Router
- **Database:** Supabase (PostgreSQL + Auth + RLS)
- **AI:** Anthropic Claude (server-side only via API routes)
- **Styling:** Tailwind CSS
- **Deployment:** Vercel

---

## Deploying to Vercel

Add all environment variables from `.env.example` in the Vercel dashboard under **Settings → Environment Variables**. Do not commit `.env.local`.
