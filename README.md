# InvestiAI — Team Investigation Workspace

A responsive Next.js MVP for insurance investigation teams. The UI includes case tracking, team workspace screens, a simulated customer call, insurer email drafting, document checklist placeholders, activity timeline, report studio, and integration settings.

## Run locally
1. Install Node.js 20+.
2. `npm install`
3. `cp .env.example .env.local` (the demo UI runs without Supabase credentials).
4. `npm run dev` and open http://localhost:3000.

## Deploy online (Vercel)
1. Push this folder to a private GitHub repository.
2. Import the repository in Vercel.
3. Set the project root to the repository root and use the default Next.js build settings.
4. Deploy. The demo frontend works without external credentials.

## Enable team authentication and persistent data
1. Create a Supabase project.
2. Run `supabase/schema.sql` in its SQL editor.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to Vercel environment variables.
4. Implement the Supabase Auth sign-in and workspace bootstrap before inviting teammates. The current UI uses sample data in browser memory and is not yet connected to the database.

## Demo call behaviour
The call assistant is deliberately simulated. It does not dial a number, connect to a voice provider, record audio, or contact a customer. The UI shows a sample script and generated summary. Do not present simulated calls as real customer contact.

## Production integration work still required
- Connect Supabase Auth, workspace membership, database queries and private document storage.
- Add server-side role checks and audit logging; verify all RLS policies and storage policies.
- Integrate an approved voice provider only after configuring caller ID, customer consent, opt-out handling, call recording disclosure and applicable Indian telecom/privacy requirements.
- Integrate an email provider with authenticated sender domain, recipient validation, approval workflow and delivery logging. Email is draft-only in this build.
- Add WhatsApp Business Platform integration and approved templates if required.
- Add document OCR, duplicate detection, configurable checklists, evidence verification and report generation with human review.
- Add tests, rate limiting, backups, monitoring, encryption/key management and retention/deletion controls.

## Important
This is a working front-end prototype, not a production-ready claims management system. The demo records exist only in client-side React state and reset on refresh. Do not upload real customer documents or personal data until authentication, persistence, access control, encryption and retention safeguards are implemented and tested.
