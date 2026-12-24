import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin", "manager", "investigator"]);
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      return Response.json({ error: "Email integration is not configured. Set RESEND_API_KEY and EMAIL_FROM." }, { status: 503 });
    }
    const { caseId, to, subject, body } = await request.json();
    const recipient = String(to || "").trim().toLowerCase();
    if (!caseId || !/^\S+@\S+\.\S+$/.test(recipient) || !String(subject || "").trim() || !String(body || "").trim()) {
      return Response.json({ error: "A case, valid recipient, subject and message body are required." }, { status: 400 });
    }
    const { data: caseRow, error } = await ctx.supabase.from("cases").select("id,case_reference,insured_email,contact_consent,consent_captured_at,contact_consent_basis").eq("id", caseId).single();
    if (error || !caseRow) return Response.json({ error: "Case not accessible" }, { status: 404 });
    if (caseRow.insured_email && recipient === String(caseRow.insured_email).toLowerCase() && (!caseRow.contact_consent || !caseRow.consent_captured_at || !caseRow.contact_consent_basis)) {
      return Response.json({ error: "Contact consent / lawful basis is not recorded for the insured on this case." }, { status: 409 });
    }

    const log = await ctx.supabase.from("communication_logs").insert({ workspace_id: ctx.workspaceId, case_id: caseId, channel: "email", direction: "outbound", recipient, subject, body, provider: "resend", status: "queued", created_by: ctx.user.id }).select("id").single();
    if (log.error) throw log.error;
    const send = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [recipient], subject, text: body, tags: [{ name: "investiai_case", value: String(caseRow.case_reference).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 50) }] }),
      signal: AbortSignal.timeout(20000)
    });
    const result = await send.json().catch(() => ({}));
    const status = send.ok ? "sent" : "failed";
    await ctx.supabase.from("communication_logs").update({ status, provider_message_id: result.id || null, error_message: send.ok ? null : (result.message || `HTTP ${send.status}`) }).eq("id", log.data.id);
    await ctx.supabase.from("case_messages").insert({ workspace_id: ctx.workspaceId, case_id: caseId, sender_id: ctx.user.id, channel: "email", direction: "outbound", body: `To: ${recipient}\nSubject: ${subject}\n\n${body}`, provider_message_id: result.id || null, delivery_status: status });
    await ctx.supabase.from("case_events").insert({ workspace_id: ctx.workspaceId, case_id: caseId, actor_id: ctx.user.id, event_type: "communication.email", summary: status === "sent" ? `Email sent to ${recipient}` : `Email send failed for ${recipient}`, metadata: { communication_id: log.data.id } });
    if (!send.ok) return Response.json({ error: result.message || "Email provider error", communicationId: log.data.id }, { status: 502 });
    return Response.json({ ok: true, communicationId: log.data.id, providerMessageId: result.id });
  } catch (error) { return apiError(error); }
}
