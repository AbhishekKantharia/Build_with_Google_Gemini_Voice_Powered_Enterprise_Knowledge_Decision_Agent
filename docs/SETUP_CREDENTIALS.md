# Setup & Credentials (Required for Full Functionality)

## 1. Supabase
1. Create a Supabase project.
2. Get Project URL and keys from Project Settings > API:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`, server only)
3. In SQL editor, run migrations in order:
   - `supabase/migrations/0001_extensions_and_enums.sql`
   - `0002_core_schema.sql`
   - `0003_rls_and_functions.sql`
4. Run `supabase/seed/seed.sql`.
5. Create demo auth users in Supabase Auth and insert matching `profiles` + `organization_members` rows for org `00000000-0000-0000-0000-000000000001`.
6. Configure Auth redirect URLs:
   - `http://localhost:3000/**`
   - your Vercel preview/prod URLs.

## 2. Gemini API
1. Create API key in Google AI Studio.
2. Set `GEMINI_API_KEY`.
3. Verify Live model availability and update `GEMINI_LIVE_MODEL` if needed.
4. Ensure billing/quotas allow Live API + embeddings.

## 3. Vercel
1. Import GitHub repo into Vercel.
2. Add env vars from `.env.example`.
3. Deploy preview, then production.
4. Verify `/api/health`, auth, DB queries, and live voice token endpoint.

## 4. Demo Accounts (create manually in Supabase Auth)
Create users and assign roles in `organization_members`:
- operator@kaarya.demo (operator)
- engineer@kaarya.demo (maintenance_engineer)
- supervisor@kaarya.demo (supervisor)
- admin@kaarya.demo (administrator)

Use strong passwords; do not commit credentials.
