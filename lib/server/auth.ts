import { createSupabaseServerClient } from "@/lib/supabase/server";

export type WorkspaceContext = {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  user: { id: string; email?: string };
  workspaceId: string;
  memberId: string;
  role: string;
};

export async function getWorkspaceContext(allowedRoles?: string[]): Promise<WorkspaceContext> {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("UNAUTHENTICATED");
  const { data: memberships, error } = await supabase
    .from("members")
    .select("id, workspace_id, role, status, workspaces(name)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1);
  if (error) throw new Error(`WORKSPACE_LOOKUP_FAILED: ${error.message}`);
  const membership = memberships?.[0] as any;
  if (!membership) throw new Error("NO_WORKSPACE");
  if (allowedRoles?.length && !allowedRoles.includes(membership.role)) throw new Error("FORBIDDEN");
  return { supabase, user, workspaceId: membership.workspace_id, memberId: membership.id, role: membership.role };
}

export function apiError(error: unknown) {
  // Keep detailed database/provider errors in server logs only. API responses can
  // contain claimant data or infrastructure details, so expose stable messages.
  const internalMessage = error instanceof Error ? error.message : "Unknown server error";
  const status =
    internalMessage === "UNAUTHENTICATED" ? 401 :
    internalMessage === "FORBIDDEN" ? 403 :
    internalMessage === "NO_WORKSPACE" ? 409 :
    internalMessage.startsWith("WORKSPACE_LOOKUP_FAILED:") ? 503 :
    500;

  if (status >= 500) {
    console.error("[InvestiAI API]", {
      message: internalMessage,
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }

  const publicMessage =
    status === 401 ? "Please sign in to continue." :
    status === 403 ? "You do not have permission to perform this action." :
    status === 409 ? "Your account is not linked to an active firm workspace." :
    status === 503 ? "Workspace services are temporarily unavailable. Please try again." :
    "Something went wrong. Please try again or contact your firm administrator.";

  return Response.json(
    { error: publicMessage },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}
