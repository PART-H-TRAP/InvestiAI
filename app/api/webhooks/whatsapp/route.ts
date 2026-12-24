import { createHmac, timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/server/admin";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) return new Response(challenge || "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256") || "";
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return Response.json({ error: "WhatsApp webhook secret not configured" }, { status: 503 });
  const expected = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length || !timingSafeEqual(receivedBuffer, expectedBuffer)) return new Response("Invalid signature", { status: 401 });

  try {
    const sb = createSupabaseAdminClient();
    const payload = JSON.parse(raw);
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        for (const msg of value.messages || []) {
          const phone = String(msg.from || "").replace(/\D/g, "");
          const providerMessageId = String(msg.id || "");
          if (!phone || !providerMessageId) continue;

          // Never attach a claimant message to an arbitrary "latest" case. Only auto-link
          // when the sender number identifies exactly one case across this database.
          const { data: matches, error: matchError } = await sb.from("cases")
            .select("id,workspace_id,case_reference")
            .eq("insured_phone_normalized", phone)
            .limit(2);
          if (matchError) throw matchError;
          if (!matches || matches.length !== 1) continue;
          const linked = matches[0];
          const body = msg.text?.body || msg.button?.text || `Incoming WhatsApp message (${msg.type || "unknown"})`;
          const { error: insertError } = await sb.from("case_messages").insert({
            workspace_id: linked.workspace_id, case_id: linked.id, channel: "whatsapp", direction: "inbound",
            body: String(body).slice(0, 10000), provider_message_id: providerMessageId,
            delivery_status: "delivered", metadata: { from: phone, type: msg.type || "unknown" }
          });
          // Meta may retry the same webhook. The unique provider id index makes delivery idempotent.
          if (insertError && insertError.code !== "23505") throw insertError;
          if (!insertError) {
            await sb.from("case_events").insert({ workspace_id: linked.workspace_id, case_id: linked.id, event_type: "communication.whatsapp_inbound", summary: `Incoming WhatsApp message received for ${linked.case_reference}`, metadata: { provider_message_id: providerMessageId } });
          }
        }
        for (const status of value.statuses || []) {
          const providerMessageId = String(status.id || "");
          if (!providerMessageId) continue;
          const deliveryStatus = status.status === "read" ? "read" : status.status === "delivered" ? "delivered" : status.status === "failed" ? "failed" : "sent";
          await sb.from("communication_logs").update({ status: deliveryStatus }).eq("provider_message_id", providerMessageId);
          await sb.from("case_messages").update({ delivery_status: deliveryStatus }).eq("provider_message_id", providerMessageId);
        }
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Webhook processing failed" }, { status: 500 });
  }
}
