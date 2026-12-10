import { withAdminApi } from "@/lib/security/api";
import { listStaffComments } from "@/lib/cms/comments";
import type { CommentStatus } from "@/lib/supabase/database.types";

export const GET = withAdminApi(async (request) => {
  const statusRaw = new URL(request.url).searchParams.get("status") ?? "pending";
  const status =
    statusRaw === "all" ? "all" : (statusRaw as CommentStatus | "all");
  const items = await listStaffComments({ status });
  return Response.json({ items });
});
