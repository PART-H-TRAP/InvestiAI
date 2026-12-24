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
  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status = message === "UNAUTHENTICATED" ? 401 : message === "FORBIDDEN" ? 403 : message === "NO_WORKSPACE" ? 409 : 500;
  return Response.json({ error: message }, { status });
}
