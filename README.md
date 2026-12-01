# Kaarya AI

**Your Voice. Your Language. Your Enterprise. Your Actions.**

Kaarya AI is a voice-first enterprise knowledge and decision agent for manufacturing/industrial operations. It is designed to use Gemini Live native audio, Supabase (Postgres + pgvector + Auth + Storage + RLS), and Next.js/Vercel.

> **Current repository state:** foundational implementation with database migrations, auth/session plumbing, secure tool registry, confirmation-gated action APIs, and core dashboard UI. Full production deployment and end-to-end Gemini Live audio verification require external credentials (Supabase, Gemini, Vercel) not present in this workspace.

## What is implemented

- Next.js 16 App Router + TypeScript strict + Tailwind.
- Environment validation and Supabase browser/server/admin clients.
- Middleware-based session refresh/protected route handling.
- SQL migrations for core schema, enums, indexes, RLS policies, audit/confirmation tables, hybrid search RPC.
- Seed data for equipment, warehouses, inventory, documents, chunks, tickets (for environment setup).
- Secure tool registry with Zod validation, role checks, audit logging.
- Mandatory tools (server-side): `search_knowledge`, `check_inventory`, `create_maintenance_ticket`, `create_work_order`, `log_machine_fault`, `get_ticket_status`, `get_equipment_history`.
- Confirmation APIs for write actions (`/api/actions/propose`, `/api/actions/confirm`) with idempotency key support.
- Gemini Live ephemeral token endpoint (`/api/live/token`) using `@google/genai` authTokens (requires configured API key and compatible SDK behavior).
- Voice workspace UI shell with transcript, status, language selector, confirmation UI, and measured client-side response/action timings.
- Dashboards: knowledge, inventory, maintenance, work orders, analytics, admin (DB-backed where configured).

## Not yet fully complete / blocked

- **Gemini Live native audio-to-audio end-to-end** in browser (mic capture, PCM streaming, audio playback, barge-in cancel on live stream) needs credentialed integration testing and likely SDK/API adjustments against current Google docs.
- **Supabase Auth onboarding/roles admin UI** and full demo user provisioning require Supabase project credentials.
- **Document ingestion pipeline** (Storage upload, parsing PDF/DOCX/CSV, chunking, embeddings, indexing status updates) is implemented for txt/md/csv/pdf/docx extraction and chunk indexing; reprocess/archive/delete and advanced parsing hardening remain.
- **Full test suite** (Vitest/RTL/Playwright/security/accessibility/load) not yet complete.
- **Vercel production deployment** and live verification blocked without credentials/access.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy env:
   ```bash
   cp .env.example .env.local
   ```
3. Fill required values:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
4. Apply Supabase migrations in order from `supabase/migrations/`.
5. Run seed: `supabase/seed/seed.sql`.
6. Start dev server:
   ```bash
   npm run dev
   ```

## Supabase notes

- Enable pgvector extension (migration includes `create extension vector`).
- RLS is enabled on tenant-sensitive tables; server uses service role only for controlled backend operations.
- Seed data is for environment setup and should be reviewed before production use.

## Gemini Live notes

- Uses ephemeral token pattern for client-to-server Live API connections.
- Verify current model names and SDK methods in official Google docs before production use.
- Do not expose `GEMINI_API_KEY` to browser; `/api/live/token` is server-side.

## Security defaults

- No secrets committed; `.env*` ignored except `.env.example`.
- Security headers configured in `next.config.ts`.
- Write tools require explicit confirmation flow via propose/confirm endpoints.
- Audit logging for tool execution and token creation.

## Scripts

- `npm run dev` - dev server
- `npm run build` - production build
- `npm run start` - start production
- `npm run lint` - lint
- `npm run typecheck` - TypeScript checks

## Required deliverables status

This repo is an in-progress implementation. See `docs/IMPLEMENTATION_CHECKLIST.md` for detailed status and blockers. No fabricated deployment URLs or test results are included.
