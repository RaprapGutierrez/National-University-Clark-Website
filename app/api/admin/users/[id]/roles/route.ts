import { AuthError, requireDeveloper } from "@/lib/auth/rbac";
import { ASSIGNABLE_STAFF_ROLES } from "@/lib/auth/roles";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";
import type { AppRole } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

const GRANTABLE: AppRole[] = [...ASSIGNABLE_STAFF_ROLES, "developer"];

export const PUT = withAdminApi(async (request, context) => {
  const session = await requireDeveloper();
  const { id: rawId } = await (context as Ctx).params;
  const id = assertUuid(rawId);
  const body = await request.json();
  const roles = Array.isArray(body.roles) ? (body.roles as AppRole[]) : [];

  if (roles.some((r) => !GRANTABLE.includes(r))) {
    throw new AuthError("Invalid role", 400);
  }

  const supabase = await createClient();
  const { data: allDevs, error: devError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "developer");
  if (devError) throw devError;

  const otherDevelopers = (allDevs ?? []).filter((d) => d.user_id !== id);
  const keepingDeveloper = roles.includes("developer");
  if (!keepingDeveloper && otherDevelopers.length === 0) {
    throw new AuthError("Cannot remove the last developer", 400);
  }

  if (id === session.userId && !keepingDeveloper) {
    throw new AuthError("You cannot remove your own developer role", 400);
  }

  const { error: delError } = await supabase
    .from("user_roles")
    .delete()
    .eq("user_id", id);
  if (delError) throw delError;

  if (roles.length) {
    const { error: insError } = await supabase.from("user_roles").insert(
      roles.map((role) => ({
        user_id: id,
        role,
        granted_by: session.userId,
      })),
    );
    if (insError) throw insError;
  }

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "users.set_roles",
    entity_type: "profiles",
    entity_id: id,
    meta: { roles },
  });

  return Response.json({ ok: true, roles });
});
