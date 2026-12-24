import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function DELETE(_request: Request, { params }: { params: { caseId: string } }) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin"]);
    const { data: caseRow, error: caseError } = await ctx.supabase.from("cases")
      .select("id,workspace_id,case_reference").eq("id", params.caseId).single();
    if (caseError || !caseRow || caseRow.workspace_id !== ctx.workspaceId) return Response.json({ error: "Case not found or not accessible." }, { status: 404 });
    const { data: docs, error: docError } = await ctx.supabase.from("case_documents")
      .select("storage_path").eq("case_id", params.caseId);
    if (docError) throw docError;
    const paths = (docs || []).map((doc: any) => doc.storage_path).filter(Boolean);
    for (let index = 0; index < paths.length; index += 100) {
      const { error } = await ctx.supabase.storage.from("case-documents").remove(paths.slice(index, index + 100));
      if (error) throw new Error(`Files could not be removed; the case was not deleted: ${error.message}`);
    }
    const { error: deleteError } = await ctx.supabase.from("cases").delete().eq("id", params.caseId);
    if (deleteError) throw deleteError;
    await ctx.supabase.from("case_events").insert({ workspace_id: ctx.workspaceId, actor_id: ctx.user.id, event_type: "case.deleted", summary: `Case deleted: ${caseRow.case_reference}`, metadata: { case_reference: caseRow.case_reference, document_count: paths.length } });
    return Response.json({ ok: true, deletedDocuments: paths.length });
  } catch (error) {
    return apiError(error);
  }
}
