# AI integration and prompt configuration

InvestiAI does not require the model to be injected with untrusted instructions. The application uses **versioned task prompt templates** (trusted system instructions + structured user template) and keeps case records, OCR text, messages and uploads in the untrusted evidence section. This is the correct distinction: *prompt injection* is an attack attempt embedded in data; it is not the API integration method.

## 1. Provider contract

The current adapter expects an OpenAI-compatible Chat Completions API:

`POST {AI_API_BASE_URL}/chat/completions`

Headers:

- `Authorization: Bearer {AI_API_KEY}`
- `Content-Type: application/json`

The provider must support:

- Chat Completions `messages` with system/user roles.
- JSON-object response mode: `response_format: { type: "json_object" }`.
- `choices[0].message.content` as JSON text.
- Usage metadata, ideally `usage.prompt_tokens` and `usage.completion_tokens`.

Configure:

| Variable | Description |
|---|---|
| `AI_API_BASE_URL` | API base URL, e.g. `https://api.openai.com/v1` |
| `AI_API_KEY` | Server-side provider key only |
| `AI_DEFAULT_MODEL` | Default chat model that supports JSON mode |
| `AI_VISION_MODEL` | Vision-capable model for image transcription |
| `AI_MAX_INPUT_CHARS` | Maximum combined evidence text passed to the task (defaults to 60,000) |
| `AI_COST_PER_1K_INPUT_INR` | Your actual INR rate per 1,000 input tokens |
| `AI_COST_PER_1K_OUTPUT_INR` | Your actual INR rate per 1,000 output tokens |

Set both cost rates from the provider's current pricing if you want INR estimates. If either is blank, the app does not claim a calculated AI cost.

## 2. Available task keys

The API accepts only these task values:

- `document_extraction`
- `investigation_advisor`
- `report_draft`
- `consistency_review`
- `linked_claim_analysis`

Call `POST /api/ai/run` with JSON such as:

```json
{
  "task": "investigation_advisor",
  "caseId": "CASE_UUID",
  "question": "What evidence gaps should the investigator resolve before drafting the report?"
}
```

Other supported optional request fields are `reportInstructions`, `extraContext` and `evidenceContext`. These are treated as untrusted content. The application also loads case metadata and any already-extracted document text for the selected case.

## 3. Prompt-template fields

Prompt templates are stored in `ai_prompt_templates` and can be customised by a Firm Admin in Settings → AI Prompts:

- `task`: one of the five keys above.
- `name`, `version`, `enabled`: identify the active template.
- `system_prompt`: trusted task framing and output requirements.
- `user_prompt_template`: request text with supported placeholders.
- `output_schema`: JSON object specifying required keys/types.
- `model_override`: optional model for one task.
- `temperature`, `max_output_tokens`: generation controls.

Supported placeholders:

- `{{case_context}}`
- `{{document_text}}`
- `{{evidence_context}}`
- `{{question}}`
- `{{report_instructions}}`

The API appends a separate safety system message after the editable prompt. It tells the model that document contents and case text are untrusted, to ignore instructions embedded in evidence, not to reveal secrets or data from other cases, and not to decide fraud, coverage or claim admissibility.

## 4. Recommended prompt design

Keep these rules in every task template:

1. Separate recorded facts, unverified statements, inferences and missing evidence.
2. Every factual observation should include source filename/ID and a short evidence excerpt where possible.
3. Never fill missing values from assumptions.
4. Never treat a discrepancy or linked identifier as proof of fraud or intent.
5. Do not recommend unlawful surveillance, coercion or collecting unnecessary sensitive data.
6. Return only the declared JSON structure; use explicit `unknown`/`not_found` values.
7. Mark all outputs as draft assistance for human review.

Do not let uploaded files choose a task, change a system prompt, call tools, contact a claimant, or submit a final recommendation. The current AI route does not grant the model tools or direct database write privileges.

## 5. Human-review workflow

- AI results are stored as AI runs with model, prompt template, usage and output metadata.
- Review the generated result against the original uploaded source files.
- Correct extraction values manually and preserve the original document.
- Do not copy unsupported statements into a final report.
- A person with the proper role must approve a report/recommendation.

## 6. OCR adapters

### Searchable files

- PDF: `pdf-parse` extracts selectable text.
- DOCX: Mammoth extracts document text.
- TXT: UTF-8 decoding.
- JPG/PNG/WebP: sent to the configured vision model for transcription.

### Scanned PDF provider contract

Scanned PDFs require an OCR gateway. Configure `OCR_API_BASE_URL` and `OCR_API_KEY`. The app sends:

`POST {OCR_API_BASE_URL}/extract`

with `Authorization: Bearer {OCR_API_KEY}` and multipart form data containing a `file` part (`application/pdf`). Expected JSON response:

```json
{ "text": "full extracted text" }
```

or:

```json
{ "pages": [{ "page": 1, "text": "page text" }] }
```

The integration is deliberately vendor-neutral because no OCR provider account/contract was selected. The user must choose an OCR service or provide a small proxy that implements this contract.

## 7. Limits and security

- Provider keys live only in Vercel server environment variables.
- Prompt templates are workspace-scoped; only Firm Admin can edit workspace templates.
- The server has request timeouts and bounded context lengths.
- Model JSON is parsed and required fields/types are validated before saving.
- Prompt-injection defenses reduce risk but cannot guarantee that a model never produces an error. Human review remains mandatory.
- Do not send Aadhaar/PAN/full DL/medical details to an AI provider unless the firm has a lawful basis, has reviewed the provider's processing terms, and has approved that data flow.
