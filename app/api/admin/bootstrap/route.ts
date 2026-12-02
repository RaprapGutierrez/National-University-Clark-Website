import { AuthError } from "@/lib/auth/rbac";
import { applySecurityHeaders } from "@/lib/security/headers";
import {
  enforceBootstrapLimit,
  enforcePublicAdminMutation,
  timingSafeEqualString,
} from "@/lib/security/request-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseConfig } from "@/lib/supabase/env";

function opaque404() {
  const res = Response.json({ error: "Not found" }, { status: 404 });
  applySecurityHeaders(res, { isAdmin: true });
  return res;
}

function jsonError(message: string, status: number) {
  const res = Response.json({ error: message }, { status });
  applySecurityHeaders(res, { isAdmin: true });
  return res;
}

async function findAuthUserByEmail(
  admin: ReturnType<typeof createAdminClient>,
  email: string,
) {
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  return (
    data?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ??
    null
  );
}

/**
 * Create the first developer, or recover an existing staff password.
 * Requires SETUP_SECRET. Recovery works after bootstrap is complete.
 */
export async function POST(request: Request) {
  if (!hasSupabaseConfig()) return opaque404();

  const setupSecret = process.env.SETUP_SECRET?.trim();
  if (!setupSecret) return opaque404();

  try {
    enforcePublicAdminMutation(request);
    enforceBootstrapLimit(request);
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonError(error.message, error.status);
    }
    return opaque404();
  }

  let body: {
    secret?: string;
    email?: string;
    password?: string;
    full_name?: string;
    mode?: "create" | "recover";
  };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  if (!body.secret || !timingSafeEqualString(body.secret, setupSecret)) {
    return opaque404();
  }

  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");
  const fullName = body.full_name?.trim() || "NU Clark Developer";
  const mode = body.mode === "recover" ? "recover" : "create";

  if (!email || password.length < 12) {
    return jsonError("Email and password (min 12 characters) are required", 400);
  }

  const admin = createAdminClient();

  const { count, error: countError } = await admin
    .from("user_roles")
    .select("*", { count: "exact", head: true })
    .eq("role", "developer");

  if (countError) {
    return jsonError(
      "Database not ready. Apply supabase/migrations first, then retry.",
      503,
    );
  }

  const developerExists = (count ?? 0) > 0;

  if (mode === "create" && developerExists) {
    return jsonError(
      "Setup already completed. Use Recover password on this page, or sign in.",
      409,
    );
  }

  if (mode === "recover" && !developerExists) {
    return jsonError(
      "No developer exists yet. Use Create developer instead.",
      400,
    );
  }

  let userId: string | null = null;
  let created = false;

  const existing = await findAuthUserByEmail(admin, email);

  if (mode === "recover") {
    if (!existing) {
      return jsonError("No staff account found for that email.", 404);
    }

    const { data: roles, error: rolesError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", existing.id);

    if (rolesError) {
      return jsonError("Could not verify staff access.", 500);
    }

    const roleList = (roles ?? []).map((r) => r.role);
    if (!roleList.includes("developer") && !roleList.includes("superadmin")) {
      return jsonError("That email does not have staff access.", 403);
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(
      existing.id,
      { password, email_confirm: true },
    );
    if (updateError) {
      return jsonError("Could not update password.", 400);
    }

    userId = existing.id;
    await admin.from("profiles").upsert({
      id: userId,
      email,
      full_name: fullName,
    });

    await admin.from("audit_logs").insert({
      actor_id: userId,
      action: "bootstrap.recover",
      entity_type: "user_roles",
      entity_id: userId,
      meta: { email },
    });

    const res = Response.json({
      ok: true,
      recovered: true,
      email,
      next: "/admin/login",
    });
    applySecurityHeaders(res, { isAdmin: true });
    return res;
  }

  // Create path (no developer yet)
  if (existing) {
    userId = existing.id;
    const { error: updateError } = await admin.auth.admin.updateUserById(
      userId,
      { password, email_confirm: true, user_metadata: { full_name: fullName } },
    );
    if (updateError) {
      return jsonError("Could not update existing auth user.", 400);
    }
  } else {
    const { data: createdUser, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

    if (createError || !createdUser.user) {
      return jsonError(
        createError?.message || "Could not create user",
        400,
      );
    }
    userId = createdUser.user.id;
    created = true;
  }

  await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
  });

  const { error: roleError } = await admin.from("user_roles").upsert(
    [
      { user_id: userId, role: "developer" },
      { user_id: userId, role: "superadmin" },
    ],
    { onConflict: "user_id,role" },
  );

  if (roleError) {
    return jsonError("Could not assign roles", 500);
  }

  await admin.from("audit_logs").insert({
    actor_id: userId,
    action: "bootstrap.developer",
    entity_type: "user_roles",
    entity_id: userId,
    meta: { email, created },
  });

  const res = Response.json({
    ok: true,
    created,
    email,
    next: "/admin/login",
  });
  applySecurityHeaders(res, { isAdmin: true });
  return res;
}

export async function GET() {
  if (!hasSupabaseConfig() || !process.env.SETUP_SECRET?.trim()) {
    return opaque404();
  }

  try {
    const admin = createAdminClient();
    const { count, error } = await admin
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "developer");

    if (error) {
      return Response.json({
        ready: false,
        migrationApplied: false,
        bootstrapOpen: false,
        recoverOpen: false,
      });
    }

    const open = (count ?? 0) === 0;
    return Response.json({
      ready: true,
      migrationApplied: true,
      bootstrapOpen: open,
      recoverOpen: !open,
    });
  } catch {
    return Response.json({
      ready: false,
      migrationApplied: false,
      bootstrapOpen: false,
      recoverOpen: false,
    });
  }
}
