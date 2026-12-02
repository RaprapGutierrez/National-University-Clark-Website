import { requirePermission } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { createClient } from "@/lib/supabase/server";

export const GET = withAdminApi(async (request) => {
  await requirePermission("cms.read");
  const { searchParams } = new URL(request.url);
  const limit = Math.min(
    Math.max(Number(searchParams.get("limit") ?? 12), 1),
    40,
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity_type, entity_id, meta, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  const actorIds = [
    ...new Set((data ?? []).map((row) => row.actor_id).filter(Boolean)),
  ] as string[];

  let names = new Map<string, string>();
  if (actorIds.length) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", actorIds);
    names = new Map(
      (profiles ?? []).map((p) => [
        p.id,
        p.full_name || p.email || "Staff member",
      ]),
    );
  }

  return Response.json({
    items: (data ?? []).map((row) => ({
      ...row,
      actor_name: row.actor_id
        ? (names.get(row.actor_id) ?? "Staff member")
        : "System",
    })),
  });
});
