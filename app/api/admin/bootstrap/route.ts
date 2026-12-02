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

/**
 * One-time developer bootstrap.
 * Requires SETUP_SECRET and that no developer exists yet.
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
      const res = Response.json(
        { error: error.message },
        { status: error.status },
      );
      applySecurityHeaders(res, { isAdmin: true });
      return res;
    }
    return opaque404();
  }

  let body: {
    secret?: string;
    email?: string;
    password?: string;
    full_name?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.secret || !timingSafeEqualString(body.secret, setupSecret)) {
    return opaque404();
  }

  const email = String(body.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body.password ?? "");
  const fullName = body.full_name?.trim() || "NU Clark Developer";

  if (!email || password.length < 12) {
    return Response.json(
      { error: "Email and password (min 12 chars) are required" },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  const { count, error: countError } = await admin
    .from("user_roles")
    .select("*", { count: "exact", head: true })
    .eq("role", "developer");

  if (countError) {
    return Response.json(
      {
        error:
          "Database not ready. Apply supabase/migrations first, then retry.",
      },
      { status: 503 },
    );
  }

  if ((count ?? 0) > 0) {
    return Response.json(
      { error: "Bootstrap already completed" },
      { status: 409 },
    );
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createError || !created.user) {
    return Response.json(
      { error: "Could not create user" },
      { status: 400 },
    );
  }

  const userId = created.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
  });

  const { error: roleError } = await admin.from("user_roles").insert([
    { user_id: userId, role: "developer" },
    { user_id: userId, role: "superadmin" },
  ]);

  if (roleError) {
    return Response.json({ error: "Could not assign roles" }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_id: userId,
    action: "bootstrap.developer",
    entity_type: "user_roles",
    entity_id: userId,
    meta: { email },
  });

  const res = Response.json({
    ok: true,
    user_id: userId,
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
      });
    }

    return Response.json({
      ready: true,
      migrationApplied: true,
      bootstrapOpen: (count ?? 0) === 0,
    });
  } catch {
    return Response.json({
      ready: false,
      migrationApplied: false,
    });
  }
}
