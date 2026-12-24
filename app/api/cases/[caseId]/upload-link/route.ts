import { createHash, randomBytes } from "node:crypto";
import { getWorkspaceContext, apiError } from "@/lib/server/auth";

type RouteContext = { params: { caseId: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const ctx = await getWorkspaceContext();
    const { data: caseRow, error: caseError } = await ctx.supabase.from("cases").select("id").eq("id", params.caseId).single();
    if (caseError || !caseRow) return Response.json({ error: "Case not found or not accessible." }, { status: 404 });
    const { data, error } = await ctx.supabase.from("document_upload_links")
      .select("id,expires_at,revoked_at,max_files,max_file_size,created_at")
      .eq("case_id", params.caseId).order("created_at", { ascending: false });
    if (error) throw error;
    return Response.json({ links: data || [] });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin", "manager"]);
    const body = await request.json().catch(() => ({}));
    const ttlDays = Math.max(1, Math.min(30, Number(body.ttlDays || 7)));
    const maxFiles = Math.max(1, Math.min(50, Number(body.maxFiles || 10)));
    const maxFileSize = Math.max(1, Math.min(50, Number(body.maxFileSizeMb || 20))) * 1024 * 1024;
    const token = randomBytes(32).toString("hex");
    const hash = createHash("sha256").update(token).digest("hex");
    const { data: caseRow, error: caseError } = await ctx.supabase.from("cases").select("id,case_reference").eq("id", params.caseId).single();
    if (caseError || !caseRow) return Response.json({ error: "Case not found or not accessible" }, { status: 404 });
    const { data, error } = await ctx.supabase.from("document_upload_links").insert({
      workspace_id: ctx.workspaceId, case_id: params.caseId, token_hash: hash,
      expires_at: new Date(Date.now() + ttlDays * 86400000).toISOString(), created_by: ctx.user.id,
      max_files: maxFiles, max_file_size: maxFileSize
    }).select("id,expires_at,max_files,max_file_size").single();
    if (error) throw error;
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    return Response.json({ id: data.id, url: `${origin}/upload/${token}`, expiresAt: data.expires_at, maxFiles: data.max_files, maxFileSize: data.max_file_size });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin", "manager"]);
    const { linkId } = await request.json();
    if (!linkId) return Response.json({ error: "Upload link ID is required." }, { status: 400 });
    const { data, error } = await ctx.supabase.from("document_upload_links")
      .update({ revoked_at: new Date().toISOString() }).eq("id", linkId).eq("case_id", params.caseId)
      .select("id").maybeSingle();
    if (error) throw error;
    if (!data) return Response.json({ error: "Upload link not found or you cannot revoke it." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) { return apiError(error); }
}
