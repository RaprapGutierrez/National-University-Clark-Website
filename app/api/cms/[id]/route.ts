import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";
import {
  deleteCmsEntry,
  getCmsEntry,
  updateCmsEntry,
} from "@/lib/cms/entries";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withAdminApi(async (_request, context) => {
  const { id } = await (context as Ctx).params;
  const item = await getCmsEntry(assertUuid(id));
  if (!item) throw new AuthError("Not found", 404);
  return Response.json({ item });
});

export const PATCH = withAdminApi(async (request, context) => {
  const { id } = await (context as Ctx).params;
  await requirePermission("cms.write");
  const body = await request.json();
  const item = await updateCmsEntry(assertUuid(id), {
    type: body.type,
    slug: body.slug,
    title: body.title,
    status: body.status,
    excerpt: body.excerpt,
    body: body.body,
    metadata: body.metadata,
    cover_media_id: body.cover_media_id,
    category_id: body.category_id,
    published_at: body.published_at,
  });
  return Response.json({ item });
});

export const DELETE = withAdminApi(async (_request, context) => {
  const { id } = await (context as Ctx).params;
  await requirePermission("cms.delete");
  await deleteCmsEntry(assertUuid(id));
  return Response.json({ ok: true });
});
