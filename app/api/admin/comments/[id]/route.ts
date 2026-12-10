import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { moderateComment } from "@/lib/cms/comments";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";
import type { CommentStatus } from "@/lib/supabase/database.types";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdminApi(async (request, context) => {
  await requirePermission("cms.write");
  const { id } = await (context as Ctx).params;
  const body = await request.json();
  const status = body.status as CommentStatus;
  if (status !== "approved" && status !== "rejected") {
    throw new AuthError("status must be approved or rejected", 400);
  }
  const item = await moderateComment(assertUuid(id), status);
  return Response.json({ item });
});
