import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  createCategory,
  listCategories,
} from "@/lib/cms/categories";
import { withAdminApi } from "@/lib/security/api";

export const GET = withAdminApi(async () => {
  const items = await listCategories();
  return Response.json({ items });
});

export const POST = withAdminApi(async (request) => {
  await requirePermission("cms.write");
  const body = await request.json();
  if (!body?.name) throw new AuthError("name is required", 400);
  const item = await createCategory({
    name: String(body.name),
    slug: body.slug ? String(body.slug) : undefined,
    description: body.description ?? null,
  });
  return Response.json({ item }, { status: 201 });
});
