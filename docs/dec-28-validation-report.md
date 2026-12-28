# InvestiAI — 28 December 2026 implementation and validation

## Video review coverage

Reviewed both supplied 24 December screen recordings. The visible workflows include AI Report Studio, AI Investigation Advisor, case evidence and risk review, reports/downloads, historical weather lookup, field investigator management, WhatsApp messaging, checklist overrides, insurer master, firm branding, privacy/data requests and the AI co-pilot shortcut.

## Implemented in this archive

- Added field investigator invitation profile fields: full name, assigned city, WhatsApp number, email and editable username. Invitees still set their own password through Supabase; no shared temporary password is generated or exposed.
- Added database migration and baseline schema changes for investigator profile metadata and invitation acceptance.
- Added extra/other evidence upload to AI Report Studio, plus conservative filename-based auto-matching for unlinked documents. Automatic matching is limited to firm admins/managers and only applies high-confidence, clearly separated matches. Review all matches before relying on them.
- Added a verification snapshot in AI Report Studio linking to the case's existing verification workflow.
- Added report header/footer style selection, ten visibly distinct letterhead designs, and applied the selected saved design to report print / Save PDF output.
- Added private firm-logo upload with a separate `firm-branding-assets` Supabase Storage bucket and workspace-scoped read / firm-admin-only write policies.
- Weather city selection now uses the selected geocoding coordinates directly instead of geocoding the city name a second time.
- Added a workspace-scoped “Find Their Data” search to the Privacy & Data Requests page and starter compliance policy / platform-services agreement templates.

## Checks performed

- TypeScript transpiler syntax diagnostics: passed for all 25 `.ts` and `.tsx` source files.
- ZIP integrity: checked after packaging.
- Reviewed the migration and baseline schema for matching investigator columns, invite acceptance function and private branding bucket policies.

## Checks not possible in this environment

A dependency-backed `npm install`, `npm run typecheck` and `npm run build` could not be completed. The npm registry lookup failed with `EAI_AGAIN` for `registry.npmjs.org` (DNS/network unavailable in this environment). Syntax transpilation is not a substitute for a full Next.js production build. Run the commands in the project directory locally or let Vercel build the commit before treating the deployment as production-verified.

## Required setup for existing Supabase projects

Apply `supabase/migrations/20261228_investigator_profiles_and_report_studio.sql` in Supabase SQL Editor. This is required for the new investigator profile fields and private branding-assets bucket. New Supabase projects should run the updated `supabase/schema.sql` instead. Do not run both the baseline schema and the migration as though they were separate fresh-install scripts.

## Integration boundaries

- AI drafting requires a configured AI provider and prompt templates.
- Email requires a verified Resend sender and server credentials.
- WhatsApp requires Meta WhatsApp Business credentials, approved templates and webhook setup.
- RC, DL, FASTag and e-Challan checks require a contracted provider API and credentials. No Gridlines/government check is simulated by this archive.
- Scanned-PDF OCR requires the configured OCR adapter.
- Privacy request tracking and compliance templates do not automatically execute data export, correction, deletion or legal review.
- The temporary test-login button is a gated Supabase test-account convenience, not an authentication bypass. Disable it and remove test credentials before real customer data is entered.
