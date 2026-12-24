import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function POST(request: Request) {
  try {
    const ctx = await getWorkspaceContext(["firm_admin", "manager", "investigator"]);
    const { caseId, to, body, templateName, languageCode = "en", templateComponents = [] } = await request.json();
    if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
      return Response.json({ error: "WhatsApp integration is not configured. Add the Meta WhatsApp Cloud API access token and phone number ID." }, { status: 503 });
    }
    if (!caseId || !to || (!body && !templateName)) return Response.json({ error: "A case, recipient and message or approved template are required." }, { status: 400 });
    if (templateName && (!/^[a-z0-9_]{1,512}$/.test(String(templateName)) || !/^[a-zA-Z0-9_-]{2,20}$/.test(String(languageCode)))) {
      return Response.json({ error: "Template name or language code is invalid." }, { status: 400 });
    }
    if (templateName && (!Array.isArray(templateComponents) || templateComponents.length > 5)) return Response.json({ error: "Template components are invalid." }, { status: 400 });
    if (!templateName && String(body).length > 4096) return Response.json({ error: "WhatsApp text messages are limited to 4,096 characters." }, { status: 400 });
    const recipientDigits = String(to).replace(/\D/g, "");
    if (recipientDigits.length < 8 || recipientDigits.length > 15) return Response.json({ error: "Enter a valid international phone number." }, { status: 400 });

    const { data: caseRow, error: caseError } = await ctx.supabase.from("cases")
      .select("id,case_reference,contact_consent,consent_captured_at,contact_consent_basis,insured_phone")
      .eq("id", caseId).single();
    if (caseError || !caseRow) return Response.json({ error: "Case not accessible" }, { status: 404 });
    if (!caseRow.contact_consent || !caseRow.consent_captured_at || !caseRow.contact_consent_basis) {
      return Response.json({ error: "Contact consent has not been recorded for this case." }, { status: 409 });
    }
    if (!caseRow.insured_phone || String(caseRow.insured_phone).replace(/\D/g, "") !== recipientDigits) {
      return Response.json({ error: "The recipient must exactly match the insured phone number recorded on this case. Update the case through an authorised workflow first." }, { status: 409 });
    }

    const version = process.env.WHATSAPP_API_VERSION || "v27.0";
    const payload: any = { messaging_product: "whatsapp", to: recipientDigits, type: templateName ? "template" : "text" };
    if (templateName) payload.template = { name: templateName, language: { code: languageCode }, components: templateComponents };
    else payload.text = { preview_url: false, body: String(body).slice(0, 4096) };
    const textBody = templateName
      ? `Approved WhatsApp template: ${templateName} (${languageCode})\nParameters: ${JSON.stringify(templateComponents)}`
      : String(body);

    // Persist the attempt before contacting Meta so a provider timeout never loses the audit record.
    const { data: log, error: logError } = await ctx.supabase.from("communication_logs").insert({
      workspace_id: ctx.workspaceId, case_id: caseId, channel: "whatsapp", direction: "outbound",
      recipient: recipientDigits, body: textBody, provider: "meta_whatsapp", status: "queued", created_by: ctx.user.id
    }).select("id").single();
    if (logError) throw logError;
    const { data: message, error: messageError } = await ctx.supabase.from("case_messages").insert({
      workspace_id: ctx.workspaceId, case_id: caseId, sender_id: ctx.user.id, channel: "whatsapp",
      direction: "outbound", body: textBody, delivery_status: "queued", metadata: { communication_id: log.id }
    }).select("id").single();
    if (messageError) {
      await ctx.supabase.from("communication_logs").update({ status: "failed", error_message: messageError.message }).eq("id", log.id);
      throw messageError;
    }

    let resp: Response;
    let data: any;
    try {
      resp = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(20000)
      });
      data = await resp.json().catch(() => ({}));
    } catch (providerError) {
      const errorMessage = providerError instanceof Error ? providerError.message : "Provider request failed";
      await ctx.supabase.from("communication_logs").update({ status: "failed", error_message: errorMessage }).eq("id", log.id);
      await ctx.supabase.from("case_messages").update({ delivery_status: "failed" }).eq("id", message.id);
      await ctx.supabase.from("case_events").insert({ workspace_id: ctx.workspaceId, case_id: caseId, actor_id: ctx.user.id, event_type: "communication.whatsapp", summary: `WhatsApp send failed for ${recipientDigits}`, metadata: { communication_id: log.id } });
      return Response.json({ error: "WhatsApp provider could not be reached. The failed attempt was recorded.", communicationId: log.id }, { status: 502 });
    }

    const msgId = data?.messages?.[0]?.id || null;
    const status = resp.ok ? "sent" : "failed";
    const providerError = resp.ok ? null : (data?.error?.message || JSON.stringify(data?.error || data) || `HTTP ${resp.status}`);
    await ctx.supabase.from("communication_logs").update({ status, provider_message_id: msgId, error_message: providerError }).eq("id", log.id);
    await ctx.supabase.from("case_messages").update({ delivery_status: status, provider_message_id: msgId }).eq("id", message.id);
    await ctx.supabase.from("case_events").insert({
      workspace_id: ctx.workspaceId, case_id: caseId, actor_id: ctx.user.id, event_type: "communication.whatsapp",
      summary: status === "sent" ? `WhatsApp submitted to Meta for ${recipientDigits}` : `WhatsApp send failed for ${recipientDigits}`,
      metadata: { communication_id: log.id, provider_message_id: msgId }
    });
    if (!resp.ok) return Response.json({ error: data?.error?.message || "WhatsApp provider error", communicationId: log.id }, { status: 502 });
    return Response.json({ ok: true, communicationId: log.id, providerMessageId: msgId });
  } catch (error) {
    return apiError(error);
  }
}
