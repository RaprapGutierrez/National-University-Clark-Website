import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  ASSIGNABLE_STAFF_ROLES,
  EDITOR_ASSIGNABLE_ROLES,
} from "@/lib/auth/roles";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";
import type { AppRole } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withAdminApi(async (request, context) => {
  const session = await requirePermission("users.write");
  const { id: rawId } = await (context as Ctx).params;
  const id = assertUuid(rawId);
  const body = await request.json();
  const roles = Array.isArray(body.roles) ? (body.roles as AppRole[]) : [];

  const grantable: AppRole[] = session.isDeveloper
    ? [...ASSIGNABLE_STAFF_ROLES, "developer"]
    : [...EDITOR_ASSIGNABLE_ROLES];

  if (roles.some((r) => !grantable.includes(r))) {
    throw new AuthError(
      session.isDeveloper
        ? "Invalid role"
        : "Administrators can only assign Editor access",
      400,
    );
  }

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", id);
  if (existingError) throw existingError;

  const existingRoles = (existing ?? []).map((r) => r.role as AppRole);
  const hadProtected = existingRoles.some(
    (r) => r === "developer" || r === "superadmin",
  );

  // Non-developers must not strip or rewrite Administrator/Developer accounts.
  if (!session.isDeveloper && hadProtected) {
    throw new AuthError(
      "Only a developer can change Administrator or Developer access",
      403,
    );
  }

  if (session.isDeveloper) {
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
  } else {
    // Administrator: only toggle Editor rows; leave other roles alone.
    const { error: delError } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", id)
      .eq("role", "admin");
    if (delError) throw delError;
  }

  if (roles.length) {
    const toInsert = session.isDeveloper
      ? roles
      : roles.filter((r) => r === "admin");
    if (toInsert.length) {
      const { error: insError } = await supabase.from("user_roles").insert(
        toInsert.map((role) => ({
          user_id: id,
          role,
          granted_by: session.userId,
        })),
      );
      if (insError) throw insError;
    }
  }

  const { data: finalRoles, error: finalError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", id);
  if (finalError) throw finalError;

  const nextRoles = (finalRoles ?? []).map((r) => r.role as AppRole);

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "users.set_roles",
    entity_type: "profiles",
    entity_id: id,
    meta: { roles: nextRoles },
  });

  return Response.json({ ok: true, roles: nextRoles });
});
