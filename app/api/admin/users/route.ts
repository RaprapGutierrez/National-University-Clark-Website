import {
  AuthError,
  jsonAuthError,
  requireDeveloper,
  requirePermission,
} from "@/lib/auth/rbac";
import {
  ASSIGNABLE_STAFF_ROLES,
  ROLE_LABELS,
} from "@/lib/auth/roles";
import type { AppRole } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const GRANTABLE: AppRole[] = [...ASSIGNABLE_STAFF_ROLES, "developer"];

function randomTempPassword() {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  let out = "Nu!";
  for (let i = 0; i < 12; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export async function GET() {
  try {
    await requirePermission("users.read");
    const supabase = await createClient();

    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url, is_active, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;

    const { data: roles, error: rolesError } = await supabase
      .from("user_roles")
      .select("user_id, role");
    if (rolesError) throw rolesError;

    const rolesByUser = new Map<string, AppRole[]>();
    for (const row of roles ?? []) {
      const list = rolesByUser.get(row.user_id) ?? [];
      list.push(row.role);
      rolesByUser.set(row.user_id, list);
    }

    return Response.json({
      items: (profiles ?? [])
        .map((p) => ({
          ...p,
          roles: rolesByUser.get(p.id) ?? [],
        }))
        // Staff directory: people with roles, or everyone if developer is auditing
        .sort((a, b) => {
          const aStaff = a.roles.length > 0 ? 0 : 1;
          const bStaff = b.roles.length > 0 ? 0 : 1;
          return aStaff - bStaff;
        }),
      roleLabels: ROLE_LABELS,
    });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireDeveloper();
    const body = await request.json();
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const role = body.role as AppRole;
    const fullName = body.full_name ? String(body.full_name).trim() : undefined;
    const passwordInput =
      typeof body.password === "string" && body.password.trim()
        ? body.password.trim()
        : null;

    if (!email || !GRANTABLE.includes(role)) {
      throw new AuthError("Valid email and role are required", 400);
    }

    // Developers may invite other developers; staff get assignable roles.
    if (role === "developer" && !session.isDeveloper) {
      throw new AuthError("Developer required", 403);
    }

    const admin = createAdminClient();
    const tempPassword = passwordInput ?? randomTempPassword();
    let createdNew = false;
    let userId: string | undefined;

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: fullName ? { full_name: fullName } : undefined,
      });

    if (!createError && created?.user?.id) {
      userId = created.user.id;
      createdNew = true;
    } else {
      const { data: list } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      const existing = list?.users?.find(
        (u) => u.email?.toLowerCase() === email,
      );
      if (!existing) {
        throw createError ?? new AuthError("Could not create user", 400);
      }
      userId = existing.id;
    }

    await admin.from("profiles").upsert({
      id: userId,
      email,
      full_name: fullName ?? null,
      is_active: true,
    });

    const supabase = await createClient();
    const { error: roleError } = await supabase.from("user_roles").upsert(
      {
        user_id: userId,
        role,
        granted_by: session.userId,
      },
      { onConflict: "user_id,role" },
    );
    if (roleError) throw roleError;

    await supabase.from("audit_logs").insert({
      actor_id: session.userId,
      action: "users.grant_role",
      entity_type: "user_roles",
      entity_id: userId,
      meta: { email, role, createdNew },
    });

    return Response.json(
      {
        ok: true,
        user_id: userId,
        created: createdNew,
        // Only return a password when we just created the account.
        temporaryPassword: createdNew ? tempPassword : null,
        message: createdNew
          ? "Staff account created. Share the temporary password securely."
          : "Role granted to existing account.",
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonAuthError(error);
  }
}
