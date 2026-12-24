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

## Outbound AI voicebot

Intentionally disabled and not included in this release.
