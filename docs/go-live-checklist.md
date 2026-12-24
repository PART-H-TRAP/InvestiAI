# Go-live checklist

Do not enter real claimant, policy, vehicle, health or identity data until the checks below have been completed by the firm.

## Infrastructure

- [ ] Supabase project uses an approved region and is on a plan suitable for the firm's availability, backup and storage needs.
- [ ] Production and development projects are separate.
- [ ] Supabase schema completed without SQL errors.
- [ ] `case-documents` Storage bucket is private.
- [ ] Vercel Production variables are set; secret keys are not public or committed.
- [ ] Custom domain, TLS and redirect URLs are correct.
- [ ] Database backups/PITR policy and restore test are documented.
- [ ] Monitoring and provider error alerts are configured.

## Authentication and permissions

- [ ] Email confirmation is enabled and email delivery works.
- [ ] First user has Firm Admin role.
- [ ] Each role is tested in a separate browser/session.
- [ ] Investigator cannot access an unassigned case.
- [ ] Accountant is read-only.
- [ ] Reviewer can review documents/reports but cannot create/assign cases.
- [ ] Invite links expire and can only be accepted by the invited email.
- [ ] Admin MFA is enabled in Supabase/auth provider where available.

## Case and evidence workflow

- [ ] Case creation and checklist seeding work.
- [ ] Investigator assignment, status changes and due dates work.
- [ ] Visit creation/edit/status and notes work.
- [ ] Authenticated document uploads/downloads work.
- [ ] Claimant upload link expiry, revoke and max-file/max-size limits are tested.
- [ ] PDF/DOCX/image extraction is tested using non-sensitive sample files.
- [ ] Malware scanning and quarantine provider is selected and integrated before accepting untrusted files at scale.
- [ ] Document review/verification and rejected-document reasons work.
- [ ] Case deletion and storage cleanup are tested against a disposable case.

## AI

- [ ] Provider contract and data processing terms are reviewed.
- [ ] AI keys are server-only.
- [ ] Each task returns valid JSON with required fields.
- [ ] Prompt injection samples in uploaded documents are tested and ignored.
- [ ] Unsupported/low-confidence extraction is clearly marked.
- [ ] Human reviewer checks all report drafts and recommendations.
- [ ] Cost estimates use the actual model rates, not placeholder rates.

## Communications and verification

- [ ] Resend domain is verified and test messages are delivered.
- [ ] WhatsApp Business number, token, webhook verification and signature checks work.
- [ ] Customer consent/lawful basis and opt-out handling have been approved.
- [ ] WhatsApp message templates are approved and match the app configuration.
- [ ] Inbound unmatched messages are handled manually until the unmatched inbox is implemented.
- [ ] Verification vendor is contracted, approved, sandbox-tested and mapped to the adapter contract.
- [ ] Every external verification response stays review-required until a human checks it.

## Privacy and legal operations

- [ ] Firm has documented purpose, lawful basis, notices, access and disclosure handling.
- [ ] Personal data minimisation, masking and redaction are configured in operations.
- [ ] Retention schedule is approved; automated retention deletion is not included yet, so manual procedures are documented.
- [ ] Data-subject request, correction and deletion handling process exists.
- [ ] Incident/breach response and access review are documented.
- [ ] Cross-border AI/OCR/email processing has been reviewed contractually and legally.

## Production acceptance

- [ ] `npm run typecheck` passes.
- [ ] `npm run build` passes in CI/Vercel.
- [ ] SQL has been executed in the target Supabase project.
- [ ] RLS and Storage negative-access tests pass.
- [ ] End-to-end role workflows pass with test accounts.
- [ ] A backup restore test succeeds.
- [ ] Firm owner signs off on production use.
