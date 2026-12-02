import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { assertUuid } from "@/lib/security/filters";
import {
  deleteMedia,
  publicMediaUrl,
  updateMediaMeta,
} from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withAdminApi(async (_request, context) => {
  await requirePermission("media.read");
  const { id } = await (context as Ctx).params;
  const safeId = assertUuid(id);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("media_assets")
    .select("*")
    .eq("id", safeId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new AuthError("Not found", 404);
  return Response.json({
    item: { ...data, url: publicMediaUrl(data.bucket, data.path) },
  });
});

export const PATCH = withAdminApi(async (request, context) => {
  const { id } = await (context as Ctx).params;
  const body = await request.json();
  const item = await updateMediaMeta(assertUuid(id), {
    alt: body.alt,
    folder: body.folder,
  });
  return Response.json({
    item: { ...item, url: publicMediaUrl(item.bucket, item.path) },
  });
});

export const DELETE = withAdminApi(async (_request, context) => {
  const { id } = await (context as Ctx).params;
  await requirePermission("media.delete");
  await deleteMedia(assertUuid(id));
  return Response.json({ ok: true });
});
