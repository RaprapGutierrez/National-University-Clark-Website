import { AuthError } from "@/lib/auth/rbac";
import { listRevisions, restoreRevision } from "@/lib/cms/revisions";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withAdminApi(async (_request, context) => {
  const { id } = await (context as Ctx).params;
  const items = await listRevisions(assertUuid(id));
  return Response.json({ items });
});

export const POST = withAdminApi(async (request, context) => {
  const { id } = await (context as Ctx).params;
  const body = await request.json();
  const revisionId = body?.revisionId ? String(body.revisionId) : "";
  if (!revisionId) throw new AuthError("revisionId is required", 400);
  const item = await restoreRevision(assertUuid(id), assertUuid(revisionId, "revisionId"));
  return Response.json({ item });
});
