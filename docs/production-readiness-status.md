# InvestiAI production-readiness status

## Release status: deployment candidate, not approved for real claimant data

This release is based on `InvestiAI-ai-caller-restored-2026-12-29(1).zip`. It preserves the existing Next.js + Supabase application and applies a small security hardening change to API error handling. It is not represented as a fully production-ready SaaS release because the checks below require the actual Supabase and Vercel projects and could not be completed from source files alone.

## Work completed in this source review

- Reviewed the application structure, API route inventory, Supabase schema, RLS policies, role checks, environment template and existing go-live checklist.
- Confirmed the project uses Supabase Auth, PostgreSQL RLS, private `case-documents` storage and optional provider integrations.
- Updated `lib/server/auth.ts` so unexpected database/provider errors are logged server-side and stable, non-sensitive messages are returned to the browser. This avoids returning raw internal error strings in API responses.
- Preserved the existing product features and provider adapters; no paid provider is required to browse and operate the core app once Supabase is configured.

## Important limitations identified

1. **Build verification:** dependency installation did not complete in the build environment. `npm run typecheck` and `npm run build` have therefore not been verified. Run both locally and in Vercel before production.
2. **Tenant switching:** the current app selects the earliest active membership. It does not provide a workspace switcher for a user who belongs to multiple firms. Use separate logins / one active firm membership per login until this is implemented and tested.
3. **Role coverage:** the schema includes `firm_admin`, `manager`, `investigator`, `reviewer` and `accountant`, while the originally agreed initial product roles were admin, manager and investigator. Reviewer/accountant behaviour must be tested screen-by-screen; do not assume the additional roles are fully complete.
4. **RLS and storage:** policies exist in the SQL schema, but they have not been executed against or penetration-tested on the target Supabase project. A schema file is not proof that the live project has the same policies.
5. **Public claimant uploads:** signed upload links and file-signature checks exist. Rate limiting, malware scanning/quarantine and concurrent upload-limit stress tests are not included. Do not expose upload links publicly at scale until abuse controls are added.
6. **Retention:** the app stores a retention-days setting, but automatic deletion/archival and legal-hold jobs are not implemented. The firm needs an operational retention procedure.
7. **External providers:** AI, OCR, Resend email, WhatsApp, Vapi voice and external verification require valid provider accounts, credentials, contracts and end-to-end tests. Empty credentials mean these features are unavailable; no mock success should be assumed.
8. **Backups and recovery:** backup configuration and a restore test must be completed in the actual Supabase project.
9. **Privacy/compliance:** the firm must validate lawful basis, notices, consent, data processing terms, retention, access, incident response and cross-border processing before uploading real claimant information.

## Free-first operating mode

- Keep Supabase and Vercel on free tiers for development/testing only, subject to their current plan limits and terms.
- Leave AI, OCR, voice, WhatsApp, email and verification credentials unset until a provider is intentionally selected. Core database-backed case workflows still require a configured Supabase project.
- Do not enable temporary test login in production. Keep both test-login flags false and remove test credentials.
- Do not treat free hosting as a guarantee of commercial production suitability or uptime. Confirm current provider terms before offering the service commercially.

## Required checks before real production use

- [ ] Install dependencies successfully (`npm install`).
- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes.
- [ ] Apply `supabase/schema.sql` to a fresh test Supabase project, or apply only the documented pending migrations to an existing project after backup and schema comparison.
- [ ] Confirm `case-documents` and `firm-branding-assets` are private and have the intended storage policies.
- [ ] Test two separate firms and verify no cross-firm read/write/download access.
- [ ] Test each role using separate accounts, including assigned/unassigned investigator case access and reviewer/accountant restrictions.
- [ ] Test invitations, expiry, wrong-email rejection and one-time acceptance.
- [ ] Test case create/update/delete, assignments, checklists, visits, uploads, signed downloads, reports and audit events.
- [ ] Test public upload expiry/revocation, file type mismatch, file size limit and repeated requests.
- [ ] Test AI prompt-injection samples and confirm all AI outputs remain drafts pending human review.
- [ ] Test provider webhooks and signature/verification configuration before enabling integrations.
- [ ] Configure backup and successfully restore a test backup.
- [ ] Complete the firm's privacy, consent, retention and incident-response review.

## Deployment sequence

1. Back up the current GitHub repository and export/backup the current Supabase database.
2. Test this release locally first. Do not replace the live project until the build and role/security checks pass.
3. Compare the current live database schema with `supabase/schema.sql` and migration files. Do not blindly rerun the full schema against a live database.
4. Apply only migrations that are genuinely pending, in chronological order, using Supabase SQL Editor.
5. Add the required Supabase URL and publishable/anon key to Vercel environment variables. Keep secret/service-role keys server-only and out of GitHub.
6. Push the code to the existing `InvestiAI` repository and let Vercel build the connected branch.
7. Verify authentication, firm membership, cases, document access and role restrictions in the deployed environment using test data.
8. Keep real claimant data out until every required production check above is complete.

## Build commands

```bash
npm install
npm run typecheck
npm run build
npm run start
```
