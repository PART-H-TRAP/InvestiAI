# InvestiAI — Insurance Investigation Workspace

A responsive Next.js prototype for insurance investigation teams. This version includes the redesigned operations dashboard plus the All Cases, New Case, Analytics and case-detail workflows.

## Included modules

### Dashboard
- Top navigation, global search, notification/message entry points and trial banner.
- KPI cards for active cases, documents received/pending and high-risk cases.
- Investigation volume matrix across eight investigation types.
- Case stage tracking, cross-case fraud signal preview and API usage/cost summary.
- Visit scheduler with today, tomorrow, next-seven-days, date-range and overdue filters.
- Aging-wise pendency, searchable activity feed and recent cases.

### All Cases
- Search across case reference, claim/policy number, insured, vehicle, type and investigator.
- Filters by investigation type, status, risk and age; sorting and row-count selection.
- Investigator reassignment, open case, messages entry point, checklist preview and delete action.
- CSV export of the filtered case list.

### New Case
- Investigation type, insured/claimant, policy/claim number, phone, investigator, insurer, loss/due dates and incident location.
- Vehicle and incident details plus field-investigator instructions.
- Workload-based auto-assignment recommendation and SLA-based due-date suggestion.
- Checklist preview based on the selected investigation type.
- Consent confirmation. Optional identity fields are deliberately not saved by this prototype.

### Case workspace
- Overview, Checklist, Visit Timeline, AI Data Cards, Audit Trail and Risk Assessment tabs.
- Status and investigator updates, firm-admin instructions and final recommendation.
- Linked-claim screening preview, case message thread, checklist and upload-link previews.
- Demo call, email draft and report-preview entry points.

### Analytics
- Total cases, average turnaround for closed cases, closure rate, high-risk rate and overdue cases.
- Case-volume chart with Last 30 days, Last 6 months, Year to date and Last 12 months views.
- Investigator performance, status breakdown and cases by insurer.
- CSV export of the analytics summary.

## Run locally

1. Install Node.js 20 or later.
2. In this project directory run `npm install`.
3. Optionally copy `.env.example` to `.env.local`. The prototype UI does not require Supabase credentials.
4. Run `npm run dev` and open `http://localhost:3000`.

## Deploy with Vercel

1. Push the project files to the root of the `InvestiAI` GitHub repository.
2. Import that repository in Vercel.
3. Set Root Directory to `./`, Framework Preset to Next.js and leave the build/install settings at their defaults.
4. Deploy. A new GitHub commit on the connected branch should trigger another deployment.

## Prototype data and integration status

- Case and visit changes are stored in browser `localStorage` on the current device/browser. They do not sync between team members or devices.
- The preloaded case, visit, activity and API usage records are sample/demo records.
- Fraud matching only compares identifiers currently present in the local sample cases. Matches are leads for human review, not a fraud finding.
- Voice dictation, AI formatting, AI extraction, weather, verification providers, WhatsApp and external document upload are not connected. Related actions are labelled or described as previews/demos.
- Email and report actions prepare local drafts/previews; they do not send messages or make external AI calls.
- The checklist is a configurable starting point, not insurer-approved legal or policy guidance.

## Before using real claimant data

This is a front-end prototype, not a production claims-management system. Before entering real personal, claim or document data, implement and test Supabase Auth, workspace membership and role enforcement, server-side authorization, private object storage, encryption/key management, consent records, audit logging, retention/deletion controls, rate limits, backups and monitoring. Review all Supabase row-level security and storage policies. Do not store full Aadhaar, PAN or driving-licence numbers in this demo.

For production calls, email and WhatsApp, configure approved providers, customer consent, opt-out handling, caller ID/sender identity, delivery logging and applicable Indian privacy/telecom requirements. Every AI-generated observation or report must be reviewed against source evidence by an authorised human before use.
