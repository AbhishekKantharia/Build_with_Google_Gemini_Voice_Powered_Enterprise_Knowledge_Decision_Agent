# Security Notes (Kaarya AI)

## Implemented (code-level)
- Supabase Auth session handling via SSR middleware/client/server helpers.
- Protected app routes via `middleware.ts`.
- Server-side tool registry with Zod validation, role checks, and audit logging (`src/lib/tools/*`).
- Confirmation-gated write actions via `/api/actions/propose` and `/api/actions/confirm`.
- Idempotency key support for write tools.
- Env validation (`src/lib/env.ts`); `.env*` ignored, `.env.example` committed.
- Basic security headers in `next.config.ts`.
- Gemini API key kept server-side; ephemeral token endpoint requires authenticated membership.

## Database security (migration-defined, needs live verification)
- RLS enabled on tenant-sensitive tables in migrations.
- Org membership/role helper functions and policies defined.
- **Not verified in live Supabase** from this environment.

## Known gaps / required hardening
- Full prompt-injection resistance testing and document-instruction isolation.
- Rate limiting is in-memory (not distributed) — replace with durable store for production.
- File upload validation needs stricter MIME sniffing, size limits, AV/malware scanning as appropriate.
- CSRF/origin protections for state-changing routes should be reviewed for deployment config.
- PDF/DOCX ingestion parsers must be sandboxed/validated before enabling.
- Secrets rotation, logging redaction, monitoring/alerting, and incident response not configured.
- No live security penetration test performed.
