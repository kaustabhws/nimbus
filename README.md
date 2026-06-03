# Nimbus — NVIDIA NIM AI Chat

A production-grade AI chat workspace built on **NVIDIA NIM**, with streaming
responses, reasoning mode, multimodal uploads, conversation history, and a
performance-analytics dashboard. Designed to feel as polished as ChatGPT,
Claude, and Perplexity.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**,
**Tailwind CSS v4**, **shadcn/ui**, **Framer Motion**, **Prisma + PostgreSQL**,
**Clerk**, **Zustand**, **React Hook Form + Zod**, **UploadThing**, and
**Recharts**.

> **Note on the framework version**: the scaffold ships **Next.js 16**, which has
> breaking changes from earlier versions (async `params`/`searchParams`/
> `cookies()`/`headers()`, `middleware` → `proxy`, Turbopack by default). The code
> follows the conventions in `node_modules/next/dist/docs/`. Clerk still requires
> the edge `middleware.ts` convention, so that file is retained intentionally
> (the build prints a deprecation notice — this is expected).

## Features

- **Streaming chat** — token-by-token responses with TTFT/TPS metrics, stop &
  regenerate, edit & resend, markdown + syntax-highlighted code, auto-scroll.
- **Reasoning mode** — toggle `chat_template_kwargs.enable_thinking` per message
  for reasoning-capable models; the thinking trace is shown and stored.
- **Conversation system** — create, rename, pin, delete, search (⌘K), and export
  to Markdown. Titles auto-generated from the first message.
- **Multimodal uploads** — images, video, and documents via UploadThing, wired
  into NIM vision models.
- **Analytics** — total requests, avg TTFT/TPS/total time, token spend, daily
  usage, model & reasoning breakdowns (Recharts).
- **Settings & onboarding** — per-user encrypted NIM key, model, temperature,
  max tokens, top-p, top-k, system prompt, reasoning default, theme.
- **Security** — AES-256-GCM-encrypted API keys, server-only AI calls, Clerk
  auth guards, Zod validation, per-user rate limiting, same-origin checks.
- **Polish** — light/dark/system themes, glassmorphism, gradients, Framer Motion
  animations, command palette, skeletons, empty/error states, full mobile support.

## Architecture

```
src/
├── app/                 # routes: (auth), (onboarding), (dashboard), api/
├── actions/             # 'use server' mutations (user, conversations, messages, settings)
├── components/          # shared UI + ui/ (shadcn primitives)
├── features/            # chat, sidebar, onboarding, settings, analytics
├── hooks/               # use-mobile, use-copy-to-clipboard
├── lib/                 # prisma, auth, encryption, env, constants, rate-limit, validations
├── services/            # ai/ (provider abstraction + NIM impl), storage/ (UploadThing)
├── types/               # client-safe DTOs
└── utils/               # formatters, title generation
```

The **AI provider abstraction** (`services/ai/`) lets you add OpenAI, Anthropic,
Gemini, Groq, etc. by implementing the `AIProvider` interface — no frontend
changes required.

## Setup

### 1. Prerequisites

- Node.js **20.9+** (tested on 24)
- A **PostgreSQL** database (Neon, Supabase, Railway, or local)
- A **Clerk** application — <https://dashboard.clerk.com>
- An **UploadThing** app — <https://uploadthing.com>
- An **NVIDIA NIM** API key — entered per-user at onboarding (not an env var)

### 2. Environment

```bash
cp .env.example .env
# Generate an encryption key:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Fill in `.env`:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | Clerk API keys |
| `ENCRYPTION_KEY` | base64-encoded 32-byte key (command above) |
| `UPLOADTHING_TOKEN` | UploadThing v7 token |

The Clerk redirect URLs in `.env.example` are pre-set so first-time users land
on `/onboarding` and returning users on `/chat`.

### 3. Database

```bash
npm install          # runs `prisma generate` via postinstall
npm run db:push      # create tables from prisma/schema.prisma
```

### 4. Run

```bash
npm run dev          # http://localhost:3000
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | `prisma generate` + production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:push` | Push the Prisma schema to the database |
| `npm run db:studio` | Open Prisma Studio |

## Deployment (Vercel)

1. Push to GitHub and import into Vercel.
2. Add all `.env` variables in the project settings.
3. Set a hosted PostgreSQL `DATABASE_URL`.
4. Deploy — `npm run build` runs `prisma generate` automatically.

After deploy, run `npm run db:push` against the production database once (or add
a `prisma migrate deploy` step) to create the schema.

> The in-memory rate limiter is per-instance. For multi-instance/serverless
> scale, back `lib/rate-limit.ts` with Redis (e.g. Upstash) — the call sites only
> depend on the `checkRateLimit` shape.
