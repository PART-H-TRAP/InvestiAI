# Supabase and Vercel setup

This guide connects the application to a real shared database, user authentication and private document storage.

## 0. Decide whether this is a new database

The supplied `supabase/schema.sql` is the baseline schema for a **new, empty Supabase project**. It is not a complete migration from every earlier prototype schema. If you already ran an earlier InvestiAI SQL file in your current project or entered data there, do not run this file again blindly. Create a new Supabase project for this release, or have the existing schema inspected and migrated first.

## 1. Create a Supabase project

1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and create a project in your organisation.
2. Name it `InvestiAI`.
3. Choose the database region according to your firm's data-location, insurer-contract and legal requirements. Do not choose a region solely for latency without checking those requirements.
4. Set and store a strong database password in a password manager.
5. Wait for the database to finish provisioning.

## 2. Apply the database and storage schema

1. Open the project → SQL Editor → New query.
2. Open this repository's `supabase/schema.sql` file.
3. Copy the entire file into SQL Editor and run it once against the new empty project.
4. Confirm the query succeeds. It creates tenant/workspace tables, roles, case data, checklist templates, audit records, private storage bucket and Row Level Security policies.
5. Open Storage and confirm a **private** bucket named `case-documents` exists. Do not change it to public.

If SQL Editor reports an error, stop and share the complete error plus the line number. Do not proceed with partially-created schema.

## 3. Copy the three Supabase values

Open Project → Connect, or Settings → API Keys. Current Supabase projects provide:

- Project URL, for example `https://your-ref.supabase.co`.
- Publishable key beginning `sb_publishable_...`.
- Secret key beginning `sb_secret_...`.

The project also accepts legacy `anon` and `service_role` JWT keys, but Supabase says these legacy keys are being deprecated in early 2027. Prefer the new publishable/secret pair. The publishable key is intended to appear in browser code; the secret key bypasses Row Level Security and must remain server-side only. See [Supabase API key guidance](https://supabase.com/docs/guides/getting-started/api-keys).

Add the values to Vercel as follows:

| Vercel variable | Value | Exposure |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Browser + server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Browser + server |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` | Server only |
| `NEXT_PUBLIC_SITE_URL` | Exact deployed URL, e.g. `https://your-domain.com` | Browser + server |

Do not add `SUPABASE_SECRET_KEY` with a `NEXT_PUBLIC_` prefix. Never commit `.env.local`, secret keys or provider tokens to GitHub.

## 4. Set Supabase Authentication URLs

1. In Supabase, open Authentication → URL Configuration.
2. Set Site URL to the exact production URL from Vercel (or your custom domain).
3. Add these Redirect URLs:
   - `https://YOUR-VERCEL-DOMAIN/auth/callback`
   - `http://localhost:3000/auth/callback` (only if you will develop locally)
4. Under Authentication → Providers, make sure Email is enabled.
5. Decide whether email confirmation should be required. For a real team platform, keep confirmation enabled and configure the project's email delivery settings before inviting users.

The app's signup callback exchanges the confirmation code and then provisions a default workspace on first sign-in. The first user who creates a workspace becomes its Firm Admin. Team members should be added through the app's Team page using a workspace invitation; do not ask people to self-sign-up and expect them to join your workspace automatically.

## 5. Upload the application to GitHub and deploy

1. Extract the complete project ZIP.
2. Upload the **contents of the project root** to the root of the existing GitHub repository named `InvestiAI`. It must include `app/`, `lib/`, `supabase/`, `docs/`, `middleware.ts`, `package.json`, `tsconfig.json`, `next.config.mjs`, `.env.example` and `README.md`.
3. Keep your repository's `.gitignore`. Do not upload `.env.local` or any real credentials.
4. Commit the update.
5. In Vercel, make sure the project is connected to the `InvestiAI` repository, Root Directory is `./`, and Framework Preset is Next.js.
6. Add the environment variables from step 3 in Vercel Project Settings → Environment Variables. Enable Production and Preview only where appropriate. Keep secrets restricted to server runtime.
7. Redeploy the latest commit after setting variables.

## 6. Create the Firm Admin account

1. Open the deployed InvestiAI website.
2. Select Create Account and register the first administrator using a work email.
3. If email confirmation is enabled, confirm from your inbox and return to the app.
4. Sign in. The app creates the default workspace and adds this user as `firm_admin`.
5. Open Team and invite one test user as `investigator`, another as `reviewer`, and optionally a `manager`.
6. Have each invitee accept the link using the exact email address that received the invitation.

Current application behaviour selects the user's earliest active workspace. Use one active workspace per login until a workspace-switching screen is added.

## 7. Test the data and permissions before entering real claims

Use invented test data only:

1. Firm Admin creates a case and assigns it to the test investigator.
2. Investigator signs in on a separate browser/device and confirms they can see the assigned case but not unassigned cases.
3. Investigator updates case progress, checklist notes and visit details.
4. Reviewer signs in, reviews evidence and confirms/rejects document status and reviews draft reports/recommendations.
5. Accountant signs in and confirms data is read-only.
6. Firm Admin revokes a claimant upload link and confirms it no longer accepts uploads.
7. Try to access another workspace's case ID while signed in as a different user. The request must be denied.
8. Confirm the activity log records case creation, status, assignment and communication changes.

## 8. Local development (optional)

1. Install Node.js 20 or later.
2. Copy `.env.example` to `.env.local`.
3. Add the same four Supabase settings as step 3, using the new publishable/secret key formats.
4. Run `npm install`, then `npm run typecheck`, then `npm run build`.
5. Run `npm run dev` and open `http://localhost:3000`.

## 9. Existing data migration

This package includes the new schema baseline. It does not include an automated importer from browser localStorage or earlier demo versions. If you have important records in the older application, export/record them and migrate them only after field mapping and a backup. Do not copy demo records into production as genuine investigation records.
