# Deployment (Kaarya AI)

## Current deployment
- Vercel project: `gallagherandmohan/kaarya-ai`
- Production URL: https://kaarya-ai-lemon.vercel.app
- Deployment ID: `dpl_B18PjqwCaLj9v39b82Pz4nCSLhya`
- Inspector: https://vercel.com/gallagherandmohan/kaarya-ai/B18PjqwCaLj9v39b82Pz4nCSLhya
- Build: passed on Vercel (Next.js 16.4.6, 20 static pages generated)
- `/api/health`: reachable, reports `supabaseConfigured:false` and `geminiConfigured:false`
- Security headers verified on production URL (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)

The application code is deployed. Supabase/Gemini runtime credentials are not configured in this environment, so auth, RLS, live audio, embeddings, ingestion, and database writes cannot be verified until those env vars are added in Vercel and the database is migrated/seeded.

## Target
- Frontend/API: Vercel (Next.js App Router)
- Database/Auth/Storage: Supabase PostgreSQL
- AI: Google Gemini Live API + embeddings

## Required runtime env vars
Set these in Vercel (Preview + Production) from `.env.example`:
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`)
- `GEMINI_API_KEY`
- `GEMINI_LIVE_MODEL`
- `GEMINI_EMBEDDING_MODEL`

## Remaining setup
1. Apply Supabase migrations in `supabase/migrations/` in order.
2. Run `supabase/seed/seed.sql` (environment seed data only).
3. Create Auth users and link `profiles` + `organization_members` roles.
4. Create Supabase Storage bucket `documents` and apply storage policies/RLS.
5. Redeploy after env vars are set; Vercel will rebuild automatically on push or via `vercel deploy --prod`.

## Verification checklist (must be verified with real systems)
- [x] Live Vercel URL accessible
- [x] Vercel production build succeeded
- [x] Security headers present
- [ ] Supabase auth works on deployed URL
- [ ] Gemini Live native audio works on deployed URL
- [ ] Knowledge retrieval returns citations from seeded docs
- [ ] Confirmed ticket/work order/fault action persists in DB
- [ ] Audit logs written
- [ ] RLS/role checks verified
