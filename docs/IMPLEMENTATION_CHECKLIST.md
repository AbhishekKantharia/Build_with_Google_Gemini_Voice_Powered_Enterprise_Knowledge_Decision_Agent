# Kaarya AI - Implementation Checklist

## Status Legend
- [ ] Not started
- [~] In progress
- [x] Completed
- [!] Blocked / needs external credentials

## Phase 1: Foundation
- [~] Project scaffold (Next.js, TS, Tailwind, ESLint)
- [ ] Environment validation (`.env.example`, runtime config)
- [ ] Supabase client setup (browser/server/service role separation)
- [ ] Database migrations and seed scripts
- [ ] Auth (sign-in, sign-out, password recovery, profile/org bootstrap)
- [ ] RBAC and permission middleware

## Phase 2: Core Data & Knowledge
- [ ] Normalized schema with RLS on tenant-sensitive tables
- [ ] Seeded manufacturing demo data
- [ ] Document ingestion pipeline (upload, extract, chunk, embed, index)
- [ ] Hybrid retrieval (pgvector + FTS + metadata filters)
- [ ] Grounded answers with citations

## Phase 3: Voice & Agent
- [ ] Gemini Live native audio integration (ephemeral token flow)
- [ ] Voice workspace UI (waveform, states, transcript, controls)
- [ ] Interrupt/barge-in handling
- [ ] Language preference and Hinglish/code-switch handling
- [ ] Tool registry with validation, authz, audit, idempotency
- [ ] Mandatory tools: search_knowledge, check_inventory, create_maintenance_ticket, create_work_order, log_machine_fault, get_ticket_status, get_equipment_history
- [ ] Confirmation protocol for write actions

## Phase 4: Product UI
- [ ] Landing page
- [ ] Auth/onboarding
- [ ] Main voice workspace
- [ ] Knowledge explorer
- [ ] Inventory dashboard
- [ ] Maintenance dashboard
- [ ] Work-order management
- [ ] Admin dashboard
- [ ] Analytics dashboard + ROI calculator
- [ ] Demo mode with seeded accounts/data

## Phase 5: Quality & Deployment
- [ ] Unit/integration/e2e/security/accessibility tests
- [ ] Latency and performance instrumentation
- [ ] Security hardening and audit
- [ ] Vercel deployment config
- [ ] README/DEPLOYMENT/SECURITY/TESTING docs
- [!] Live deployment verification (requires credentials)

## External Dependencies / Blockers
- [!] Supabase project URL, anon key, service role key
- [!] Gemini API key for Live API and embeddings
- [!] Vercel deployment token/project linkage (if deploying from CLI)
- [!] Optional Google OAuth credentials

## Notes
- No secrets committed.
- Mock integrations must be clearly labeled; core voice/retrieval/DB actions must be real when credentials are provided.
- Demo data is simulated and labeled.
