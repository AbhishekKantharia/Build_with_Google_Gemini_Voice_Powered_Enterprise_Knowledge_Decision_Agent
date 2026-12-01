# Deployment (Kaarya AI)

## Status
**Not deployed from this environment.** No Vercel/Supabase/Gemini credentials are available here, so live deployment and deployed verification are blocked.

## Target
- Frontend/API: Vercel (Next.js App Router)
- Database/Auth/Storage: Supabase PostgreSQL
- AI: Google Gemini Live API + embeddings

## Prerequisites
- Supabase project with URL, anon key, service role key.
- Gemini API key with Live API access.
- Vercel project linked to this repo.

## Steps
1. Configure env vars in Vercel (Preview + Production) from `.env.example`.
2. Apply Supabase migrations in `supabase/migrations/` in order.
3. Run `supabase/seed/seed.sql`.
4. Create demo Auth users and link `profiles` + `organization_members` roles.
5. Create Supabase Storage bucket `documents` and apply storage policies/RLS.
6. Deploy to Vercel preview, verify:
   - `/api/health`
   - sign-in/session
   - DB-backed dashboards
   - `/api/live/token` (authorized)
   - voice workspace mic/audio on HTTPS
   - confirmation-gated write action creates real DB record
7. Promote to production after checks pass.

## Verification checklist (must be verified with real systems)
- [ ] Live Vercel URL accessible
- [ ] Auth works on deployed URL
- [ ] Gemini Live native audio works on deployed URL
- [ ] Knowledge retrieval returns citations from seeded docs
- [ ] Confirmed ticket/work order/fault action persists in DB
- [ ] Audit logs written
- [ ] Security headers present
- [ ] RLS/role checks verified
