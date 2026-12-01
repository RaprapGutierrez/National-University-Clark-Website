import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/supabase/database.types";
import type { StaffSession } from "@/lib/auth/rbac";

/** True only when the signed-in user has at least one staff role. */
export async function resolveStaffSession(): Promise<StaffSession | null> {
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  if (error || !claimsData?.claims?.sub) return null;

  const userId = claimsData.claims.sub as string;
  const email =
    typeof claimsData.claims.email === "string"
      ? claimsData.claims.email
      : null;

  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (rolesError || !roles?.length) return null;

  const roleList = roles.map((r) => r.role as AppRole);
  return {
    userId,
    email,
    roles: roleList,
    isDeveloper: roleList.includes("developer"),
    isSuperadmin: roleList.includes("superadmin"),
  };
}

export async function getAuthUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub as string;
}
