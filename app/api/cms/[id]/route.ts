import {
  AuthError,
  jsonAuthError,
  requirePermission,
} from "@/lib/auth/rbac";
import {
  deleteCmsEntry,
  getCmsEntry,
  updateCmsEntry,
} from "@/lib/cms/entries";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const item = await getCmsEntry(id);
    if (!item) throw new AuthError("Not found", 404);
    return Response.json({ item });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    await requirePermission("cms.write");
    const body = await request.json();
    const item = await updateCmsEntry(id, body);
    return Response.json({ item });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    await requirePermission("cms.delete");
    await deleteCmsEntry(id);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonAuthError(error);
  }
}
