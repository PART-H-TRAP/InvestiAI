# InvestiAI — source audit and free-first release plan

Audit date: 29 December 2026  
Source archive: `InvestiAI-ai-caller-restored-2026-12-29(1).zip`

## Executive summary

This archive is a substantial Next.js 14 + React 18 + Supabase application, not a blank prototype. It already contains case management, team administration, private document storage, public claimant upload links, visits, reports, AI workflows, communications adapters, verification adapters, analytics and an optional Vapi outbound caller.

It is **not yet production-verified**. The archive itself documents that dependency-backed build checks, live database execution, provider round trips, storage/RLS penetration tests and end-to-end role tests remain outstanding. I could not complete a dependency install in this environment, so I cannot honestly certify a production build.

The recommended path is to preserve the existing application and harden it incrementally, rather than rebuild it wholesale.

## What exists in the source

| Area | Present in archive | Audit assessment |
|---|---|---|
| Application | Next.js App Router, TypeScript, React | Keep |
| Authentication | Supabase SSR auth and middleware | Keep; test session refresh and redirects |
| Tenant model | `workspaces`, `members`, workspace-scoped tables and RLS | Good foundation; needs live negative-access tests |
| Cases | CRUD, assignment, status, priority, case workspace | Keep; test every role |
| Documents | Private Storage bucket, signed claimant upload flow, file signature checks | Keep; add rate limiting, malware scanning/quarantine and concurrency-safe quotas |
| AI | Configurable task prompts and provider adapter | Optional; requires paid provider credentials for real inference |
| Reports | Section drafting, versions, branding and print output | Keep; verify report approval and evidence traceability |
| Communications | Resend and Meta WhatsApp adapters | Optional; require provider accounts, sender approval and credentials |
| Voice | Vapi outbound call workflow and signed webhook | Optional; not free and not launch-ready without provider/legal validation |
| Verification | Linked-case matching plus external vendor adapter | Linked-case matching can run without vendor; government/official checks need contracted provider |
| Weather | Weather/location routes | Confirm provider and usage limits before relying on as free |
| Analytics | Case/investigator/insurer/stage reporting | Keep; validate metrics against database records |
| Privacy | Request register and policy templates | Tracking only; no automatic fulfilment or deletion scheduler |

## Important implementation findings

1. **The main UI is concentrated in `app/page.tsx` (about 183 KB / 341 very long lines).** This is a maintenance and regression risk. Preserve behaviour first, then split by feature into smaller components and hooks.
2. **The SQL schema is extensive (about 64 KB) and has workspace-aware RLS policies.** That is a good base, but policy text is not proof of isolation. Test cross-workspace reads, writes, Storage access, signed links and service-role endpoints using two separate test workspaces.
3. **Workspace selection currently takes the user's earliest active membership.** The README explicitly says a workspace switcher is not included. A login with memberships in multiple firms cannot select the intended firm in this release.
4. **The schema and app include additional `reviewer` and `accountant` roles**, beyond the three initial roles selected for the product. Their permissions and UI exposure need a deliberate role audit before external firms are onboarded.
5. **The claimant upload API uses service-role access and bearer links.** It checks expiry/revocation, declared and actual size, and file signatures. However, link endpoints need abuse/rate controls and upload quota enforcement should be concurrency-safe. Malware scanning is not present.
6. **The application has no dependency lockfile in the archive.** Add and commit `package-lock.json` from a trusted Node 20+ environment so Vercel builds are reproducible.
7. **The existing go-live checklist correctly lists uncompleted checks.** It must remain a release gate, not be treated as proof that the checks have passed.
8. **Internal API errors were returned to clients verbatim.** This release hardens the shared API error handler so unexpected server errors are logged server-side and clients receive a generic message. Expected 401/403/409 access errors remain readable.
9. **The outbound caller had a generic fallback document list and a global firm-name override.** This release now pauses the call if there are no outstanding required checklist items, surfaces checklist lookup failures, and uses the current workspace's firm name to avoid cross-firm branding leakage.

## Free-first operating mode

The following should be the default deployment configuration:

- Supabase Free for initial development/testing: current listed limits include 500 MB database, 1 GB file storage and 5 GB egress; low-activity projects may pause after a week. It does not include automatic backups or point-in-time recovery.
- Vercel Hobby is restricted to personal, non-commercial use under Vercel's current terms. Because InvestiAI is intended to become a paid multi-firm SaaS, Hobby is suitable only for a non-commercial prototype/testing phase—not the eventual commercial production deployment.
- Leave AI, OCR, email, WhatsApp, external verification and Vapi credentials unset until a provider is intentionally enabled.
- Use manual in-app workflows where an external provider is absent. Never show a send/call/verification as successful when no provider call occurred.
- Use synthetic test data only until security, privacy, backup and restore checks pass.
- Keep all server secrets in the deployment environment, never in the repository or `NEXT_PUBLIC_*` variables.

“Free” does not mean unlimited or automatically production-suitable. Hosting and database free tiers have quotas, service restrictions and backup/availability limits. A commercial multi-tenant SaaS may require paid plans or legal/terms review before launch.

## Release gates before real customer data

- `npm ci`, `npm run typecheck` and `npm run build` pass in CI.
- Fresh Supabase schema and all incremental migrations apply cleanly to a disposable project.
- RLS negative tests pass across at least two workspaces and all roles.
- Storage access and public upload links pass expiry, revocation, quota and cross-tenant tests.
- Auth, invitation, password reset, email confirmation and account recovery are tested.
- Provider-disabled states are clear and cannot create false success records.
- Backup/restore, retention, deletion, incident response and firm privacy/legal documents are approved.
- File scanning/quarantine is in place before accepting untrusted documents at production scale.
- Provider-specific consent, sender verification, webhook signatures and telecom compliance are validated before enabling communications/voice.

## Build verification status

- Archive listing and ZIP integrity: passed.
- Source and SQL review: completed as a static audit.
- Dependency install: timed out in this environment.
- Typecheck: **not verifiable here** because dependencies and Node type packages are not installed in the extracted archive; running `tsc` without dependencies produces expected missing-module/type errors.
- Next.js production build: not run successfully.
- Live Supabase schema, RLS, Storage, provider and browser end-to-end tests: not run.

Do not label this archive production-certified until the release gates above pass in the actual deployment environment.
