# InvestiAI — Insurance Investigation Operations Platform

InvestiAI is a multi-user Next.js application for insurance investigation firms. It is designed to use Supabase for authentication, tenant-isolated PostgreSQL data and private evidence storage; Vercel for hosting; and optional external providers for AI, email, WhatsApp, OCR and verification.

**Outbound AI calling is an optional provider-backed module.** It remains inactive until Vapi, WhatsApp, email and database setup are completed.

## Product modules

- **Dashboard:** operational KPIs, eight investigation categories, five case stages, exact-identifier cross-case leads, verification/AI usage and cost history, visit schedule filters, aging buckets, activity stream and recent cases.
- **All Cases:** searchable/filterable list, CSV export, case assignment, status and priority workflow, and a case workspace with Overview, Checklist, Visit Timeline, Evidence, Messages, AI Data Cards, Risk Assessment, Audit Trail and Recommendations.
- **New Case:** case reference, insurer, claim/policy, claimant/insured contact, consent/authority records, incident and vehicle data, instructions, priority, investigator and due date. Checklist items are seeded by the database trigger from active templates.
- **Visits:** scheduled field visits with investigator, location, purpose, status and visit notes.
- **Evidence/Documents:** private case storage, authenticated upload/download, claimant upload links with expiry and revocation, document review status and selectable-text extraction for PDF/DOCX/TXT; image transcription via configured vision model; scanned-PDF OCR via an optional OCR adapter.
- **Communications:** internal case messages, outbound email through Resend, WhatsApp Cloud API messages through Meta, delivery-status webhooks and communication audit records. Outbound communication requires case contact consent and, for WhatsApp, an exact match to the insured phone recorded on the case.
- **Outbound AI Caller:** Vapi-powered customer assignment notification with a per-case script, outstanding-document reminder, end-of-call transcript/status, reviewed WhatsApp template follow-up and insurer notification email. Requires documented contact and voice-call consent, Vapi credentials, an outbound phone number, Meta template approval and Resend configuration.
- **AI workspace:** configurable task prompts for document extraction, investigation advising, report drafting, consistency review and linked-claim explanation. AI Report Studio supports extra evidence uploads, admin-reviewed filename auto-matching, case verification snapshots, section-by-section AI drafting, field notes and versioned reports. AI responses are draft assistance and require human review.
- **Verification:** internal linked-case matching plus an external-provider adapter for RC, DL, FASTag and e-Challan. Provider responses are stored as `review_required`, never automatically treated as verified facts.
- **Reports/Recommendations:** draft reports and recommendations with review states and case event history. Ten distinct letterhead header layouts, private firm-logo upload and selectable report footer styles are available; the saved firm design is applied to print / Save PDF output.
- **Team/Admin:** email invitations, firm roles, field investigator profiles (city, WhatsApp and editable username), insurer master, checklist templates, workspace settings and AI prompt templates.
- **Analytics:** case volume, turnaround, closure/risk/overdue metrics, investigator performance, insurer and stage breakdowns.

## Important deployment model

The application does **not** seed fake case records or silently switch to local browser storage. Shared functionality requires a configured Supabase project. If Supabase is missing or not configured, the application displays setup/authentication guidance rather than pretending that a record was saved.

The current workspace context selects the user's earliest active workspace. Use one workspace membership per login for this release; a workspace switcher is not included yet.

## Quick start

1. Install Node.js 20 or later.
2. Run `npm install` in this directory.
3. Copy `.env.example` to `.env.local` and fill the required Supabase values (see `docs/setup-supabase-and-vercel.md`).
4. Run `npm run typecheck` and `npm run build`.
5. Run `npm run dev` and open `http://localhost:3000`.

## Deploy to Vercel

1. Upload the **entire contents of this project folder** to the root of the existing GitHub repository named `InvestiAI` (not just the `app` folder).
2. Commit to the connected deployment branch.
3. In Vercel, keep Root Directory as `./`, Framework Preset as Next.js, and default build/install commands.
4. Add server and public environment variables in Vercel Project Settings → Environment Variables; never put secrets into GitHub.
5. Redeploy after changing environment variables. Code commits on the connected branch should trigger deployments automatically.

Detailed setup instructions are in `docs/setup-supabase-and-vercel.md`.

## Environment and integrations

- Supabase setup: `docs/setup-supabase-and-vercel.md`
- AI prompt and OCR contracts: `docs/ai-integration.md`
- External RC/DL/FASTag/e-Challan API contract: `docs/verification-provider-contract.md`
- Email, WhatsApp and integration setup: `docs/communications-integrations.md`
- Launch/security checklist: `docs/go-live-checklist.md`

## Known boundaries — do not treat these as completed integrations

- **Outbound AI Caller:** the Vapi workflow is included but remains inactive until Vapi, WhatsApp and email provider credentials are configured and the new SQL migration is applied.
- **Official verification APIs:** no insurer/vendor contract or API credentials have been supplied. No government-record check occurs until a contracted provider implements the documented adapter.
- **Scanned-PDF OCR:** requires an OCR service implementing the documented `/extract` contract. Searchable PDF, DOCX and text parsing do not require this provider.
- **WhatsApp inbound unmatched messages:** inbound messages are attached only when the sender phone matches exactly one case. Messages with no match or multiple matches are currently ignored; there is not yet an unmatched-message triage inbox.
- **WhatsApp template coverage:** the composer currently supports text-only body parameters for approved templates. Media headers and interactive template buttons are not implemented in the UI.
- **Automated scheduled reminders:** the app tracks due dates/visits/aging, but does not yet run a background reminder scheduler.
- **Malware scanning:** file-type signature checks and private storage are present, but an antivirus scanning provider/quarantine workflow is not yet integrated.
- **Retention automation:** workspace retention days are configurable as a setting, but automatic deletion jobs and legal holds are not implemented. Do not assume data is automatically purged.
- **Production build verification:** source syntax and archive integrity were checked in the build environment. A dependency-backed `next build`, live Supabase SQL execution, provider credentials, webhook round trips and role penetration tests still need to be run in your accounts before production use.

## Handling sensitive investigation data

Before real claimant information is entered, the firm must approve lawful purpose/authority, contact consent text, retention and deletion policy, access roles, backup and incident response procedures. Keep identity numbers to the minimum necessary, mask them where possible, never place them in prompts unless required, and do not send them to an AI or external verification provider without a documented legal basis and contractual approval. Review every AI observation, OCR extraction and external provider response against source evidence before relying on it.

## Browser navigation and reference workflows

InvestiAI stores page, case, report, AI Report Studio step, and case-detail tab state in browser history. Browser Back/Forward and Windows `Alt + Left` / `Alt + Right` traverse the in-app workflow. See [`docs/browser-navigation-and-reference-workflows.md`](docs/browser-navigation-and-reference-workflows.md) for the reference click map and manual QA checklist.


## Temporary test-account shortcut

The login screen can show a one-click test-account button without bypassing Supabase authentication. Create a dedicated, non-production test user in Supabase and add it to a test workspace. Configure `NEXT_PUBLIC_INVESTIAI_TEST_LOGIN_ENABLED=true`, `INVESTIAI_TEST_LOGIN_ENABLED=true`, `INVESTIAI_TEST_EMAIL`, and `INVESTIAI_TEST_PASSWORD` in Vercel only for the testing phase. The password is read only by the server route and is never sent as a public environment variable. Disable both flags and remove the test credentials before inviting real team members or entering real claimant data. This is convenience sign-in, not an authentication bypass.

## Privacy & Data Requests

The app includes a workspace-admin request register. The baseline `supabase/schema.sql` now creates the required table and RLS policies. Existing Supabase installations should apply `supabase/migrations/20261227_add_privacy_data_requests.sql`, `supabase/migrations/20261228_investigator_profiles_and_report_studio.sql` and `supabase/migrations/20261229_add_ai_outbound_caller.sql` once each in SQL Editor. The register tracks requests and status; it does not automatically disclose, correct or delete personal data.

## Production-readiness status

See [`docs/production-readiness-status.md`](docs/production-readiness-status.md) for the current audit, free-first operating constraints, known limitations and mandatory pre-production checks. This source package is a deployment candidate for controlled testing, not approval to process real claimant data. A successful dependency-backed build, live Supabase/RLS tests and role/security acceptance are still required.
