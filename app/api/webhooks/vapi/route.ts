import { createHmac, timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/server/admin";

export const runtime = "nodejs";

function verifySignature(rawBody: string, timestamp: string, signature: string, secret: string) {
  if (!timestamp || !signature || !/^\d{10,13}$/.test(timestamp)) return false;
  const timestampMs = timestamp.length === 10 ? Number(timestamp) * 1000 : Number(timestamp);
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > 10 * 60 * 1000) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const supplied = signature.replace(/^sha256=/i, "");
  if (!/^[a-f0-9]{64}$/i.test(supplied) || supplied.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(supplied, "hex"), Buffer.from(expected, "hex"));
}

export async function POST(request: Request) {
  const secret = process.env.VAPI_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Vapi webhook secret is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const timestamp = request.headers.get("x-timestamp") || "";
  const signature = request.headers.get("x-signature") || "";
  if (!verifySignature(rawBody, timestamp, signature, secret)) return Response.json({ error: "Invalid Vapi webhook signature or expired timestamp." }, { status: 401 });
  try {
    const payload = JSON.parse(rawBody);
    const message = payload?.message || payload;
    const type = String(message?.type || "");
    const providerCallId = String(message?.call?.id || message?.callId || "");
    if (!providerCallId) return Response.json({ received: true, ignored: "missing_call_id" });
    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase.from("ai_call_sessions").select("id,workspace_id,case_id,status,metadata,transcript,completed_at").eq("provider_call_id", providerCallId).maybeSingle();
    if (error) throw error;
    if (!row) return Response.json({ received: true, ignored: "unknown_call" });

    if (type === "end-of-call-report") {
      if (row.completed_at) return Response.json({ received: true, duplicate: true });
      const artifact = message.artifact || {};
      const transcript = String(artifact.transcript || "").slice(0, 50000);
      const messages = Array.isArray(artifact.messages) ? artifact.messages : [];
      const analysis = message.analysis || {};
      const summary = String(analysis.summary || "").slice(0, 8000);
      const endedReason = String(message.endedReason || "").slice(0, 200);
      const lowerReason = endedReason.toLowerCase();
      const finalStatus = /no.answer|did.not.answer|busy|voicemail|failed|unavailable|provider.error/.test(lowerReason)
        ? (lowerReason.includes("busy") ? "busy" : lowerReason.includes("answer") ? "no-answer" : "failed")
        : "completed";
      const nextMetadata = { ...(row.metadata || {}), webhook_type: type, message_count: messages.length, artifact_available: Boolean(artifact.recordingUrl) };
      const { error: updateError } = await supabase.from("ai_call_sessions").update({
        status: finalStatus, transcript: transcript || null, call_summary: summary || null,
        ended_reason: endedReason || null, recording_url: null,
        completed_at: new Date().toISOString(), metadata: nextMetadata
      }).eq("id", row.id);
      if (updateError) throw updateError;
      await supabase.from("case_events").insert({ workspace_id: row.workspace_id, case_id: row.case_id, event_type: `ai_call.${finalStatus}`, summary: finalStatus === "completed" ? "AI customer notification call completed. Follow-up communication is ready for review." : `AI customer notification call ended: ${endedReason || finalStatus}.`, metadata: { call_session_id: row.id, provider_call_id: providerCallId, ended_reason: endedReason || null } });
    } else if (type === "status-update") {
      const status = String(message.status || message.call?.status || "").toLowerCase();
      const allowed = ["queued", "ringing", "in-progress", "ended", "failed"];
      if (allowed.includes(status)) await supabase.from("ai_call_sessions").update({ status: status === "ended" ? "in-progress" : status }).eq("id", row.id);
    }
    return Response.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
