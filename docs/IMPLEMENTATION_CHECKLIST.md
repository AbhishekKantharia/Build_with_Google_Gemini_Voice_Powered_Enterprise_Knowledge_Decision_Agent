# Kaarya AI - Implementation Checklist

## Status Legend
- [ ] Not started
- [~] In progress
- [x] Completed (code-level)
- [V] Verified with live credentials/deployment
- [!] Blocked / needs external credentials

## Phase 1: Foundation
- [x] Project foundation (Next.js, TS, Tailwind, ESLint, Vitest/Playwright config)
- [x] Environment validation (`.env.example`, `src/lib/env.ts`)
- [x] Supabase client setup (browser/server/admin/middleware)
- [x] Database migrations and seed scripts
- [~] Auth (sign-in route, session middleware; password recovery/OAuth/onboarding incomplete)
- [~] RBAC and permission middleware (role checks in tools/APIs; full admin UX incomplete)

## Phase 2: Core Data & Knowledge
- [x] Normalized schema with RLS policies defined in migrations
- [!] RLS/tenant isolation verified on live Supabase
- [x] Seeded manufacturing demo data (SQL)
- [~] Document ingestion pipeline (upload endpoint + txt/md/csv extraction/chunk/embed; PDF/DOCX/reprocess/archive/delete incomplete)
- [x] Hybrid retrieval RPC (pgvector + FTS) + `search_knowledge` tool
- [~] Grounded answers with citations (retrieval returns citations; full voice answer grounding/UI polish incomplete)

## Phase 3: Voice & Agent
- [~] Gemini Live native audio integration (ephemeral token + browser connect/mic/PCM playback implemented; live verification pending)
- [~] Voice workspace UI (transcript/status/language/confirm/latency; waveform polish pending)
- [~] Interrupt/barge-in handling (playback stop + interrupt signal; live timing verification pending)
- [~] Language preference and Hinglish/code-switch handling (prompt/UI; real multilingual verification pending)
- [x] Tool registry with validation, authz, audit, idempotency
- [x] Mandatory tools implemented server-side
- [x] Confirmation protocol for write actions (propose/confirm APIs + UI)

## Phase 4: Product UI
- [x] Landing page
- [~] Auth/onboarding (sign-in only; recovery/onboarding pending)
- [~] Main voice workspace (implemented; live audio verification pending)
- [~] Knowledge explorer (list and upload implemented)
- [~] Inventory dashboard (DB-backed when configured)
- [~] Maintenance dashboard (DB-backed when configured)
- [~] Work-order management (DB-backed when configured)
- [~] Admin dashboard (audit preview; CRUD/config incomplete)
- [~] Analytics dashboard + ROI calculator (configurable assumptions; real metrics pending)
- [!] Demo mode with seeded accounts/data fully provisioned

## Phase 5: Quality & Deployment
- [~] Tests: lint/build/unit pass locally; integration/e2e/security/a11y/load missing
- [~] Latency and performance instrumentation (basic client markers; full instrumentation pending)
- [~] Security hardening and audit (baseline; live audit pending)
- [x] Vercel production deployment (build succeeded: https://kaarya-ai-lemon.vercel.app)
- [x] README/DEPLOYMENT/SECURITY/TESTING docs created
- [!] Credentialed live verification on deployed URL (requires Supabase/Gemini env vars)

## External Dependencies / Blockers
- [!] Supabase project URL, anon key, service role key
- [!] Gemini API key for Live API and embeddings
- [!] Vercel deployment token/project linkage
- [!] Optional Google OAuth credentials

## Verification Snapshot (local, this environment)
- `npm run lint`: pass
- `npm run build`: pass
- `npm run test`: pass (2 tests)

## Notes
- No secrets committed.
- Do not claim live voice/RLS/deployment verified without credentialed runtime evidence.
- Seed data, if used, must be clearly labeled as environment data.
