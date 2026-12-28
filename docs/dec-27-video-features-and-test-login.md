# InvestiAI video feature additions and testing shortcut

This update is based on the two supplied screen recordings from 24 December 2026.

## Added / expanded in this update

- **Privacy & Data Requests:** administrator-only workspace request register for access, correction, deletion, objection, restriction and portability requests. Status workflow: Received → In Review → Completed / Rejected. This is a tracking register, not an automated data export or deletion engine.
- **Weather Lookup:** case-linked address reference, manual latitude/longitude lookup, date validation and recent lookup history saved in workspace settings.
- **Field Investigators:** invitation workflow from the investigator screen, role selection, workload metrics, active/closed counts and shortcuts to assigned cases. Passwords are never displayed or stored by this UI; invited investigators set their own password through Supabase.
- **WhatsApp Messaging:** firm business display profile, service message presets, case-linked recipient prefill, per-case one-click checklist send, and integration status. All messages continue through the existing server API, which verifies workspace access, recorded contact consent and exact match to the insured phone number. Actual sends require Meta credentials and approved templates where applicable.
- **Firm Branding:** firm identity fields, report footer, accent colour, ten letterhead header style selections and live preview. Logo upload is intentionally not enabled until a dedicated private branding-assets storage bucket and policies are configured.
- **Checklist Overrides:** choose the investigation type, mark a firm-specific item mandatory or optional, activate/deactivate existing overrides, and delete workspace-specific overrides.
- **AI Co-pilot quick access:** the top-bar sparkle shortcut opens the existing case-grounded AI Investigation Advisor. It does not create a second AI conversation system.

## Temporary test-account shortcut

This is a convenience sign-in to a dedicated Supabase test account, not a login bypass. Create a separate test user and add it to a test workspace. Configure these Vercel environment variables:

- `NEXT_PUBLIC_INVESTIAI_TEST_LOGIN_ENABLED=true` (controls whether the button is shown; rebuild/redeploy after changing)
- `INVESTIAI_TEST_LOGIN_ENABLED=true` (server-side route gate)
- `INVESTIAI_TEST_EMAIL` (server-side test account email)
- `INVESTIAI_TEST_PASSWORD` (server-side test account password)

The password is read only by the server endpoint and is not exposed to browser code. The route checks the request origin and returns no-store session data. Do not use an account containing real customer information. Disable both flags and remove the credentials after the testing phase. Never add the password to GitHub or a `NEXT_PUBLIC_` variable.

## Supabase database update

For an existing Supabase project, run `supabase/migrations/20261227_add_privacy_data_requests.sql` once in SQL Editor. The baseline `supabase/schema.sql` also includes the table for a new project. RLS restricts read/write access to firm_admin and manager roles.

## Still requires external setup / manual verification

- Meta WhatsApp Business credentials, approved templates, webhook verification, business verification and consent process.
- AI provider credentials and prompt templates for AI features.
- Custom email SMTP provider.
- Logo upload requires a separate private storage bucket.
- Privacy request execution, retention and deletion remain a human-reviewed compliance workflow.
- Historical weather can be used as contextual evidence only; verify the exact coordinates/date and preserve source output.

## Validation performed in this environment

- TypeScript/TSX parser check on every `.ts` and `.tsx` source file.
- Verified the test-login endpoint and its feature-flag checks.
- Verified the SQL migration and RLS policies are included.
- A full dependency-backed `npm run typecheck` / `npm run build` could not be completed because package installation could not reach the npm registry in this environment. Run both commands in Vercel or locally after dependencies install; do not treat parser validation as a substitute for the production build.

## December 28 implementation pass

The current project now also includes:

- Field investigator onboarding fields for full name, assigned city, WhatsApp number, email and editable login username. The secure invitation workflow remains password-based: invitees create their own password rather than receiving a shared temporary password.
- Investigator profile details saved to the workspace member record and displayed with workload and assigned-case shortcuts.
- AI Report Studio support for extra/other evidence files, high-confidence filename-based auto-matching to checklist items (admin/manager only), and a verification snapshot linking back to the case verification workflow.
- Report generation controls for the selected letterhead and footer style. Ten distinct header designs are available, and the saved design is applied to the report editor's print / Save PDF view.
- Private firm-logo upload to a dedicated `firm-branding-assets` bucket, with workspace-scoped read access and firm-admin-only upload, replacement and deletion policies.

Existing Supabase installations must apply `supabase/migrations/20261228_investigator_profiles_and_report_studio.sql` before deploying this pass. The migration adds investigator profile fields to `members` and `workspace_invites` and updates the invitation acceptance function. New installations should run the updated `supabase/schema.sql` instead.

External RC/DL/FASTag/e-Challan checks still require a contracted provider and credentials. The verification card in AI Report Studio surfaces existing requests; it does not simulate or fabricate a provider result.
