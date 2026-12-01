import {
  AuthError,
  jsonAuthError,
  requirePermission,
} from "@/lib/auth/rbac";
import {
  deleteMedia,
  publicMediaUrl,
  updateMediaMeta,
} from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    await requirePermission("media.read");
    const { id } = await params;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("media_assets")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new AuthError("Not found", 404);
    return Response.json({
      item: { ...data, url: publicMediaUrl(data.bucket, data.path) },
    });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const item = await updateMediaMeta(id, {
      alt: body.alt,
      folder: body.folder,
    });
    return Response.json({
      item: { ...item, url: publicMediaUrl(item.bucket, item.path) },
    });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    await requirePermission("media.delete");
    await deleteMedia(id);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonAuthError(error);
  }
}
