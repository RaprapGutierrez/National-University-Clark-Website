import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { sanitizeSearchQuery } from "@/lib/security/filters";
import { listMedia, publicMediaUrl, uploadMedia } from "@/lib/media/storage";

export const GET = withAdminApi(async (request) => {
  const { searchParams } = new URL(request.url);
  const result = await listMedia({
    folder: searchParams.get("folder") ?? undefined,
    q: sanitizeSearchQuery(searchParams.get("q")),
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
});

export const POST = withAdminApi(
  async (request) => {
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
  },
  { heavy: true },
);
