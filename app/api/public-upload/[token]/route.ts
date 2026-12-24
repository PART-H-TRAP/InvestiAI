import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/server/admin";

export const runtime = "nodejs";
export const maxDuration = 60;
const ALLOWED_MIME = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"
]);
const ALLOWED_CATEGORY = new Set([
  "Claim Form", "Policy Schedule", "Identity and Address Proof", "RC", "Driving Licence",
  "FIR / Police Document", "Photographs", "Bills / Estimates", "Medical Records", "Other"
]);

type RouteContext = { params: { token: string } };

async function findLink(token: string) {
  const sb = createSupabaseAdminClient();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data, error } = await sb.from("document_upload_links")
    .select("id,expires_at,revoked_at,max_files,max_file_size,case_id,workspace_id,cases(case_reference,insured_name,investigation_type)")
    .eq("token_hash", tokenHash).maybeSingle();
  if (error) throw error;
  if (!data || data.revoked_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  return { sb, link: data };
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const found = await findLink(params.token);
    if (!found) return Response.json({ error: "This secure upload link is invalid, revoked or expired." }, { status: 404 });
    const { sb, link } = found;
    const { count: docs, error: docsError } = await sb.from("case_documents").select("id", { count: "exact", head: true }).eq("case_id", link.case_id);
    if (docsError) throw docsError;
    const { count: pending, error: pendingError } = await sb.from("public_upload_sessions").select("id", { count: "exact", head: true }).eq("link_id", link.id).eq("status", "pending").gt("expires_at", new Date().toISOString());
    if (pendingError) throw pendingError;
    return Response.json({
      case: { ...(link as any).cases },
      expiresAt: link.expires_at,
      maxFiles: link.max_files,
      maxFileSize: link.max_file_size,
      remainingFiles: Math.max(0, Number(link.max_files) - Number(docs || 0) - Number(pending || 0))
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Upload service unavailable" }, { status: 503 });
  }
}

// Step 1: issue a short-lived Supabase signed upload URL. File bytes go directly to Storage,
// avoiding serverless request-body limits on Vercel for larger evidence files.
export async function POST(request: Request, { params }: RouteContext) {
  try {
    const found = await findLink(params.token);
    if (!found) return Response.json({ error: "This secure upload link is invalid, revoked or expired." }, { status: 404 });
    const { sb, link } = found;
    const body = await request.json();
    const fileName = String(body.fileName || "").trim();
    const mimeType = String(body.mimeType || "").toLowerCase();
    const fileSize = Number(body.fileSize || 0);
    const category = ALLOWED_CATEGORY.has(String(body.category)) ? String(body.category) : "Other";
    if (!fileName || fileName.length > 180 || !ALLOWED_MIME.has(mimeType) || !Number.isFinite(fileSize) || fileSize <= 0) {
      return Response.json({ error: "Choose a supported PDF, image, DOCX or text file." }, { status: 400 });
    }
    if (fileSize > Number(link.max_file_size)) {
      return Response.json({ error: `File must be no larger than ${Math.floor(Number(link.max_file_size) / 1024 / 1024)} MB.` }, { status: 413 });
    }
    const [{ count: docs, error: docsError }, { count: pending, error: pendingError }] = await Promise.all([
      sb.from("case_documents").select("id", { count: "exact", head: true }).eq("case_id", link.case_id),
      sb.from("public_upload_sessions").select("id", { count: "exact", head: true }).eq("link_id", link.id).eq("status", "pending").gt("expires_at", new Date().toISOString())
    ]);
    if (docsError) throw docsError;
    if (pendingError) throw pendingError;
    if (Number(docs || 0) + Number(pending || 0) >= Number(link.max_files)) {
      return Response.json({ error: "The upload limit for this link has been reached." }, { status: 409 });
    }

    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
    const storagePath = `${link.workspace_id}/${link.case_id}/${crypto.randomUUID()}-${safeName}`;
    const { data: signed, error: signedError } = await sb.storage.from("case-documents").createSignedUploadUrl(storagePath, { upsert: false });
    if (signedError || !signed?.token) throw signedError || new Error("Could not create a signed upload URL.");
    const { data: session, error: sessionError } = await sb.from("public_upload_sessions").insert({
      link_id: link.id, workspace_id: link.workspace_id, case_id: link.case_id,
      storage_path: storagePath, file_name: fileName, mime_type: mimeType,
      declared_size: fileSize, document_category: category,
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    }).select("id").single();
    if (sessionError) {
      await sb.storage.from("case-documents").remove([storagePath]);
      throw sessionError;
    }
    return Response.json({ sessionId: session.id, path: signed.path, token: signed.token, bucket: "case-documents" });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not start the upload" }, { status: 500 });
  }
}

function fileSignatureMatches(bytes: Buffer, mimeType: string) {
  if (mimeType === "application/pdf") return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (mimeType === "application/msword") return bytes.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]));
  if (mimeType === "text/plain") return !bytes.subarray(0, Math.min(bytes.length, 4096)).includes(0);
  return false;
}

// Step 2: confirm the object exists in Storage, verify its actual bytes, and create the case record.
export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const found = await findLink(params.token);
    if (!found) return Response.json({ error: "This secure upload link is invalid, revoked or expired." }, { status: 404 });
    const { sb, link } = found;
    const { sessionId } = await request.json();
    if (!sessionId) return Response.json({ error: "Upload session is required." }, { status: 400 });
    const { data: session, error: sessionError } = await sb.from("public_upload_sessions").select("*").eq("id", sessionId).eq("link_id", link.id).eq("status", "pending").maybeSingle();
    if (sessionError) throw sessionError;
    if (!session || new Date(session.expires_at).getTime() <= Date.now()) return Response.json({ error: "This upload session has expired. Start the upload again." }, { status: 410 });

    const { data: file, error: downloadError } = await sb.storage.from("case-documents").download(session.storage_path);
    if (downloadError || !file) return Response.json({ error: "The file has not finished uploading. Please retry." }, { status: 409 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!bytes.length || bytes.length > Number(link.max_file_size) || bytes.length !== Number(session.declared_size)) {
      await sb.storage.from("case-documents").remove([session.storage_path]);
      await sb.from("public_upload_sessions").update({ status: "cancelled" }).eq("id", session.id);
      return Response.json({ error: "Uploaded file size does not match the declared file size or the link limit." }, { status: 400 });
    }
    if (!fileSignatureMatches(bytes, session.mime_type)) {
      await sb.storage.from("case-documents").remove([session.storage_path]);
      await sb.from("public_upload_sessions").update({ status: "cancelled" }).eq("id", session.id);
      return Response.json({ error: "The file contents do not match the selected file type." }, { status: 415 });
    }

    const { data: doc, error: docError } = await sb.from("case_documents").insert({
      workspace_id: link.workspace_id, case_id: link.case_id, file_name: session.file_name,
      storage_path: session.storage_path, mime_type: session.mime_type, file_size: bytes.length,
      document_category: session.document_category, verification_status: "Pending Review", extraction_status: "Not Started"
    }).select("id,file_name,created_at").single();
    if (docError) throw docError;
    await sb.from("public_upload_sessions").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", session.id);
    await sb.from("case_events").insert({ workspace_id: link.workspace_id, case_id: link.case_id, event_type: "document.public_upload", summary: `Document uploaded through claimant link: ${session.file_name}`, metadata: { document_id: doc.id, document_category: session.document_category } });
    return Response.json({ ok: true, document: doc });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not complete the upload" }, { status: 500 });
  }
}

// Step 3: allow the browser to abandon an upload and remove the unfinalised object.
export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const found = await findLink(params.token);
    if (!found) return new Response(null, { status: 204 });
    const { sb, link } = found;
    const { sessionId } = await request.json();
    const { data: session } = await sb.from("public_upload_sessions").select("id,storage_path").eq("id", sessionId).eq("link_id", link.id).eq("status", "pending").maybeSingle();
    if (session) {
      await sb.storage.from("case-documents").remove([session.storage_path]);
      await sb.from("public_upload_sessions").update({ status: "cancelled" }).eq("id", session.id);
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Could not cancel upload" }, { status: 500 });
  }
}
