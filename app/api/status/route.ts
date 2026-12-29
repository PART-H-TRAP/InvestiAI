import { getWorkspaceContext, apiError } from "@/lib/server/auth";

export async function GET() {
  try {
    await getWorkspaceContext();
    return Response.json({
      supabase: true,
      ai: Boolean(process.env.AI_API_KEY && process.env.AI_API_BASE_URL),
      email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
      whatsapp: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_APP_SECRET),
      verification: Boolean(process.env.VERIFICATION_API_BASE_URL && process.env.VERIFICATION_API_KEY),
      publicUpload: Boolean(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
      weather: true,
      outboundVoicebot: Boolean(process.env.VAPI_API_KEY && process.env.VAPI_ASSISTANT_ID && process.env.VAPI_PHONE_NUMBER_ID && process.env.VAPI_WEBHOOK_SECRET),
      vapiWebhook: Boolean(process.env.VAPI_WEBHOOK_SECRET)
    });
  } catch (error) { return apiError(error); }
}
