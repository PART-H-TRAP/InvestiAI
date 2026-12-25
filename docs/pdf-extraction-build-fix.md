# PDF extraction build fix

This project package includes two fixes in `app/api/documents/extract/route.ts`:

1. `pdf-parse` is loaded with Node's CommonJS `require` and a local type signature,
   avoiding TypeScript's missing declaration error for `pdf-parse` v1.
2. Before creating the OCR multipart `Blob`, the Node `Buffer` is copied into a
   standalone `ArrayBuffer`. This avoids the `Buffer<ArrayBufferLike>` /
   `BlobPart` TypeScript incompatibility.

No Supabase schema, credentials, or environment values have been changed.

## Important deployment check

After uploading this project to GitHub, verify that the file in `main` contains:
- `const pdf = require("pdf-parse")`
- `const fileArrayBuffer = new ArrayBuffer(buffer.byteLength)`
- `new Blob([fileArrayBuffer]`

The Vercel build log must correspond to the commit containing these lines.
Do not redeploy an older failed deployment if it reuses an older commit.
