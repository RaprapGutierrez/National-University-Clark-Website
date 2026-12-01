import {
  AuthError,
  jsonAuthError,
  requirePermission,
} from "@/lib/auth/rbac";
import { listMedia, publicMediaUrl, uploadMedia } from "@/lib/media/storage";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await listMedia({
      folder: searchParams.get("folder") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      limit: Number(searchParams.get("limit") ?? 60),
      offset: Number(searchParams.get("offset") ?? 0),
    });
    return Response.json({
      ...result,
      items: result.items.map((item) => ({
        ...item,
        url: publicMediaUrl(item.bucket, item.path),
      })),
    });
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("media.write");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new AuthError("file is required", 400);
    }
    const folder = String(form.get("folder") ?? "");
    const alt = String(form.get("alt") ?? "");
    const item = await uploadMedia(file, { folder, alt });
    return Response.json(
      {
        item: {
          ...item,
          url: publicMediaUrl(item.bucket, item.path),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonAuthError(error);
  }
}
