import { getWorkspaceContext, apiError } from "@/lib/server/auth";

const TYPES = new Set(["RC", "DL", "FASTAG", "E_CHALLAN", "LINKED_CLAIMS"]);
export async function POST(request: Request) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin", "manager", "investigator", "reviewer"]);
    const { caseId, type, identifier } = await request.json();
    const normalizedType = String(type || "");
    const cleanIdentifier = String(identifier || "").trim();
    if (!caseId || !TYPES.has(normalizedType) || (normalizedType !== "LINKED_CLAIMS" && !cleanIdentifier)) {
      return Response.json({ error: "Case, verification type and the required identifier are needed." }, { status: 400 });
    }
    const { data: caseRow, error } = await ctx.supabase.from("cases")
      .select("id,case_reference,verification_authorized,verification_authorized_at,verification_authority_basis,vehicle_registration,policy_number,insured_phone")
      .eq("id", caseId).single();
    if (error || !caseRow) return Response.json({ error: "Case not found or not accessible" }, { status: 404 });
    if (normalizedType !== "LINKED_CLAIMS" && (!caseRow.verification_authorized || !caseRow.verification_authorized_at || !caseRow.verification_authority_basis)) {
      return Response.json({ error: "The case does not have recorded authority for external verification. Update the case with the appropriate documented legal basis first." }, { status: 409 });
    }

    if (normalizedType === "LINKED_CLAIMS") {
      const { data: related, error: matchError } = await ctx.supabase.from("cases")
        .select("id,case_reference,insured_name,investigation_type,status,vehicle_registration,policy_number,insured_phone")
        .eq("workspace_id", ctx.workspaceId).neq("id", caseId).limit(500);
      if (matchError) throw matchError;
      const matches = (related || []).flatMap((candidate: any) => {
        const reasons: string[] = [];
        if (caseRow.vehicle_registration && candidate.vehicle_registration && String(caseRow.vehicle_registration).toUpperCase() === String(candidate.vehicle_registration).toUpperCase()) reasons.push("Vehicle registration");
        if (caseRow.policy_number && candidate.policy_number && String(caseRow.policy_number) === String(candidate.policy_number)) reasons.push("Policy number");
        if (caseRow.insured_phone && candidate.insured_phone && String(caseRow.insured_phone).replace(/\D/g, "") === String(candidate.insured_phone).replace(/\D/g, "")) reasons.push("Phone number");
        return reasons.length ? [{ case_id: candidate.id, case_reference: candidate.case_reference, shared_identifiers: reasons }] : [];
      });
      const { data: row, error: insertError } = await ctx.supabase.from("verification_requests").insert({
        workspace_id: ctx.workspaceId, case_id: caseId, verification_type: normalizedType,
        identifier_last4: null, request_payload: { match_count: matches.length },
        response_payload: { matches }, status: "review_required", requested_by: ctx.user.id, completed_at: new Date().toISOString()
      }).select("id").single();
      if (insertError) throw insertError;
      await ctx.supabase.from("case_events").insert({ workspace_id: ctx.workspaceId, case_id: caseId, actor_id: ctx.user.id, event_type: "verification.linked_claims", summary: `Linked-claim check found ${matches.length} possible match(es)`, metadata: { request_id: row.id } });
      return Response.json({ requestId: row.id, status: "review_required", result: { matches }, warning: "A shared identifier is an investigation lead, not evidence of fraud. Manually verify every match." });
    }

    if (!process.env.VERIFICATION_API_BASE_URL || !process.env.VERIFICATION_API_KEY) {
      const { data: requestRow, error: insertError } = await ctx.supabase.from("verification_requests").insert({
        workspace_id: ctx.workspaceId, case_id: caseId, verification_type: normalizedType,
        identifier_last4: cleanIdentifier.slice(-4), request_payload: { configured: false }, status: "not_configured",
        requested_by: ctx.user.id, error_message: "Provider credentials have not been configured. No external check was performed."
      }).select("id").single();
      if (insertError) throw insertError;
      return Response.json({ requestId: requestRow.id, status: "not_configured", error: "Verification provider not configured. No external verification was performed." }, { status: 503 });
    }

    const { data: requestRow, error: insertError } = await ctx.supabase.from("verification_requests").insert({
      workspace_id: ctx.workspaceId, case_id: caseId, verification_type: normalizedType,
      identifier_last4: cleanIdentifier.slice(-4), request_payload: { type: normalizedType }, status: "running", requested_by: ctx.user.id
    }).select("id").single();
    if (insertError) throw insertError;
    const base = process.env.VERIFICATION_API_BASE_URL.replace(/\/$/, "");
    const response = await fetch(`${base}/checks/${normalizedType.toLowerCase()}`, {
      method: "POST", headers: { Authorization: `Bearer ${process.env.VERIFICATION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: cleanIdentifier, case_reference: caseRow.case_reference }), signal: AbortSignal.timeout(25000)
    });
    const result = await response.json().catch(() => ({}));
    await ctx.supabase.from("verification_requests").update({ status: response.ok ? "review_required" : "failed", response_payload: response.ok ? result : null, provider_reference: result.reference || result.request_id || null, error_message: response.ok ? null : (result.error || `Provider returned ${response.status}`), completed_at: new Date().toISOString() }).eq("id", requestRow.id);
    if (response.ok) {
      await ctx.supabase.from("api_usage").insert({ workspace_id: ctx.workspaceId, case_id: caseId, provider: "configured_verification_provider", service: normalizedType, units: 1, amount: Number(result.cost_inr || 0), currency: "INR", metadata: { request_id: requestRow.id }, created_by: ctx.user.id });
    }
    if (!response.ok) return Response.json({ requestId: requestRow.id, status: "failed", error: result.error || "Verification provider request failed" }, { status: 502 });
    await ctx.supabase.from("case_events").insert({ workspace_id: ctx.workspaceId, case_id: caseId, actor_id: ctx.user.id, event_type: "verification.completed", summary: `${normalizedType} verification response received for manual review`, metadata: { request_id: requestRow.id } });
    return Response.json({ requestId: requestRow.id, status: "review_required", result, warning: "Provider response is unverified output. Review the provider source and evidence before relying on it." });
  } catch (error) { return apiError(error); }
}
