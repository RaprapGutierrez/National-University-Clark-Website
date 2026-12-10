import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { deleteCategory, updateCategory } from "@/lib/cms/categories";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAdminApi(async (request, context) => {
  const { id } = await (context as Ctx).params;
  await requirePermission("cms.write");
  const body = await request.json();
  const item = await updateCategory(assertUuid(id), {
    name: body.name,
    slug: body.slug,
    description: body.description,
  });
  return Response.json({ item });
});

export const DELETE = withAdminApi(async (_request, context) => {
  const { id } = await (context as Ctx).params;
  await requirePermission("cms.delete");
  await deleteCategory(assertUuid(id));
  return Response.json({ ok: true });
});
