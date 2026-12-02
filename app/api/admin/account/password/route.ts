import { AuthError } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { createClient } from "@/lib/supabase/server";

export const POST = withAdminApi(async (request) => {
  const body = await request.json();
  const recovery = Boolean(body.recovery);
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");

  if (newPassword.length < 12) {
    throw new AuthError("New password must be at least 12 characters", 400);
  }

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.email) {
    throw new AuthError("Unauthorized", 401);
  }

  if (!recovery) {
    if (!currentPassword) {
      throw new AuthError("Current password is required", 400);
    }
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: userData.user.email,
      password: currentPassword,
    });
    if (reauthError) {
      throw new AuthError("Current password is incorrect", 400);
    }
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (updateError) {
    throw new AuthError(
      updateError.message || "Could not update password",
      400,
    );
  }

  await supabase.from("audit_logs").insert({
    actor_id: userData.user.id,
    action: "account.password_change",
    entity_type: "profiles",
    entity_id: userData.user.id,
    meta: { recovery },
  });

  return Response.json({ ok: true, message: "Password updated." });
});
