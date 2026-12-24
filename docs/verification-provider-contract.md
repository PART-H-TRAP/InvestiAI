# External verification provider contract

InvestiAI includes the workflow and secure adapter call for RC, DL, FASTag and e-Challan checks. It does **not** contain a government integration or a provider credential. These checks will remain `not_configured` until the firm selects a provider and receives an authorised API contract.

## Required environment variables

- `VERIFICATION_API_BASE_URL`: HTTPS base URL of your vendor adapter.
- `VERIFICATION_API_KEY`: server-side bearer credential.

## HTTP contract

For each verification request, InvestiAI sends:

`POST {VERIFICATION_API_BASE_URL}/checks/{type}`

Allowed `{type}` values:

- `rc`
- `dl`
- `fastag`
- `e_challan`

Headers: `Authorization: Bearer {VERIFICATION_API_KEY}` and `Content-Type: application/json`.

Request body:

```json
{
  "identifier": "provider-specific identifier supplied by the authorised user",
  "case_reference": "INV-..."
}
```

Expected successful response: JSON. Include a stable `reference` or `request_id` and optional numeric `cost_inr`. Other vendor fields are retained as provider output for the case reviewer. For non-2xx responses, return JSON with `error` or `message` and an appropriate HTTP error code.

## Security and authority requirements

1. Select only a provider that the firm/insurer is authorised to use for the relevant data and use case.
2. Obtain the required legal basis, customer consent/notice and insurer approval before querying personal or vehicle records.
3. The case must record verification authority and its basis before an external check is accepted by the workflow.
4. Do not log full identifiers. InvestiAI stores only the last four characters in the verification request record; the full value is sent only to the contracted provider over HTTPS.
5. Every returned result is stored as `review_required`. A human reviewer must compare it with the primary source and mark the outcome through the review process.
6. A linked-claims match is only a lead. It is not proof of fraud or a claim conclusion.

## What the firm must provide

- Vendor/provider name and official API documentation.
- Contract and account credentials.
- Permitted endpoints, fields, purpose, rate limits and billing model.
- Test/sandbox credentials and sample response payloads.

Once the provider is selected, its exact API format can be mapped into this stable InvestiAI adapter contract. Do not guess provider endpoints or use an unofficial scraping service for sensitive records.
