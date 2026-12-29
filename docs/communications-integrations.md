# Email and WhatsApp integrations

## Email with Resend

1. Create a Resend account at [Resend](https://resend.com/).
2. Add a domain that the firm controls.
3. Publish the DNS records Resend provides (SPF/DKIM and any recommended DMARC policy) and wait for the dashboard to show the domain as verified.
4. Create a **Sending access** API key restricted to that verified domain where possible.
5. Set in Vercel:
   - `RESEND_API_KEY`
   - `EMAIL_FROM`, e.g. `InvestiAI <claims@yourverifieddomain.in>`
6. Redeploy and send a test email to a mailbox controlled by the firm.

The app uses the Resend HTTP API and logs provider IDs/statuses. Team invitation emails are sent through the same provider; if email sending is not configured, the app returns the invitation URL for an administrator to copy and share securely. See [Resend API and key permissions](https://resend.com/docs/dashboard/api-keys/permissions).

For communication to an insured/claimant, capture and retain the approved contact consent/lawful-basis record. Do not use the platform to send unsolicited messages.

## WhatsApp Business Cloud API (Meta)

1. Create or use the firm's Meta Business Portfolio.
2. Create a Meta developer app and add WhatsApp product.
3. Connect the approved WhatsApp Business Account and business phone number.
4. Generate a system-user/permanent access token with the minimum required WhatsApp Business Messaging permissions. Keep the token server-side.
5. Record the Phone Number ID, App Secret and a long random webhook verification token.
6. Add the following Vercel variables:
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_VERIFY_TOKEN` (your own random string)
   - `WHATSAPP_APP_SECRET`
   - `WHATSAPP_API_VERSION=v27.0` (the default in this build; verify the supported version at setup time)
7. In the Meta app Webhooks configuration, set callback URL to `https://YOUR-DOMAIN/api/webhooks/whatsapp`, enter the same verify token, complete verification, then subscribe to the WhatsApp `messages` field.
8. Test a message to a number controlled by the firm and confirm provider delivery status arrives in InvestiAI.

Meta currently documents `v27.0` as its latest Graph API version in its versioning guide as of 23 December 2026. Re-check Meta's version page when you configure the app because Graph API versions change. [Meta Graph API versioning](https://developers.facebook.com/docs/graph-api/guides/versioning) · [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/).

### Message-window behaviour

The current composer supports simple text messages and approved template messages with body text parameters. Free-form text sending is subject to Meta's customer-service window and policy rules; outside the permitted window an approved template must be used. The UI does not yet support media-header templates, interactive templates, template discovery or template parameter metadata fetched automatically from Meta.

### Inbound messages

Meta webhook signatures are checked using `WHATSAPP_APP_SECRET`; duplicate provider message IDs are protected by a unique index. An inbound message is attached only if its sender number matches exactly one case in the database. At present, zero-match and multi-match messages are ignored. An unmatched inbound-message triage inbox is a remaining feature and should be added before relying on inbound WhatsApp at scale.

## Outbound AI Caller (Vapi)

The Intelligence → Outbound AI Caller workflow initiates a case-specific service notification, then prepares a WhatsApp document reminder and an insurer email after the call report arrives. The follow-up message and email are previewed and require an authorised team member to press Send; they are not silently dispatched.

### Required setup

1. Create a Vapi account and configure an assistant for a short administrative service call. The assistant must tell the insured that the case has been assigned to the firm, that an investigator will be assigned and will contact them before visiting, and that they should prepare the provided documents. It must not request OTPs, passwords, bank credentials or payment, or make claim decisions.
2. Import an outbound-capable phone number into Vapi. A free Vapi number cannot place outbound calls; use a supported imported number.
3. Set these server-only Vercel variables:
   - `VAPI_API_KEY` — private Vapi API key
   - `VAPI_ASSISTANT_ID` — configured assistant ID
   - `VAPI_PHONE_NUMBER_ID` — imported outbound phone number ID
   - `VAPI_WEBHOOK_SECRET` — long random secret used to verify webhook requests
   - `INVESTIAI_FIRM_NAME` — optional firm name spoken by the assistant
4. Configure the Vapi assistant's Server URL to `https://YOUR-DOMAIN/api/webhooks/vapi`. Create a Vapi HMAC custom credential using SHA-256, hex encoding, header `x-signature`, timestamp header `x-timestamp`, and payload format `{timestamp}.{body}`. Put that credential's secret in `VAPI_WEBHOOK_SECRET`, assign the credential ID to the assistant server configuration, and ensure `end-of-call-report` is enabled in server messages. The webhook validates the HMAC signature and a ten-minute timestamp window.
5. In the Vapi assistant, ensure a model, voice and transcriber are configured, and enable transcript generation in the assistant artifact plan (`artifactPlan.transcriptPlan.enabled`). Keep audio recording disabled unless the firm has separately approved its recording-consent and retention process. InvestiAI overrides the system prompt for each call while preserving the assistant model/voice configuration.
6. Redeploy Vercel. Run `supabase/migrations/20261229_add_ai_outbound_caller.sql` in Supabase SQL Editor before using the feature.
7. Add the matching document checklist and insurer claims email in InvestiAI. Record the case's customer-contact permission/lawful basis. Before each call, the operator must attest that specific permission for an automated service call is documented and enter its evidence reference.

### Workflow and safeguards

- The call is initiated only by a firm admin or manager, for an open case with a valid international-format customer phone number and recorded customer-contact basis.
- The app sends case reference, insured name, investigator name and outstanding required documents as Vapi assistant variables, and overrides the assistant system message for the call so the required customer-notification script is applied.
- The webhook stores the end-of-call transcript, summary and end reason in `ai_call_sessions`. The endpoint validates Vapi's HMAC `x-signature` and `x-timestamp` headers.
- Once a completed call report arrives, the UI presents an editable WhatsApp document reminder and an editable insurer email. Each is sent only after explicit confirmation and uses the existing Meta WhatsApp and Resend integrations.
- WhatsApp delivery requires recorded case contact consent, an operator confirmation that the customer agreed to receive the document list during the call, and an approved Meta template. A voice call does not open WhatsApp's 24-hour service window, so this workflow always uses an approved template. The insurer email defaults to the insurer's claims email from Insurer Master. Create and get approval for a Meta template such as: `Hello {{1}}, your insurance case {{2}} has been assigned to our firm. Please keep these documents ready: {{3}}. Our investigator will contact you before visiting. Reply here if you need assistance.` Name it `investigation_document_preparation` if available. Its ordered body parameters are: `{{1}}` customer name, `{{2}}` case reference, and `{{3}}` comma-separated pending documents. Enter the exact approved template name and language code in the caller page.
- Do not use automated calls for marketing or call a person without the required consent/authority. Follow applicable telecom, privacy and recording-consent requirements in the jurisdictions where calls are placed. Call recordings are not requested by this integration; transcript retention should follow the firm's retention policy.

Vapi reference: [Outbound calling](https://docs.vapi.ai/calls/outbound-calling) · [End-of-call report webhook](https://docs.vapi.ai/server-url/end-of-call-report).
