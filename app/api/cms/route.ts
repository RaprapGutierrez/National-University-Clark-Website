import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import {
  assertCmsType,
  assertOptionalCmsStatus,
  sanitizeSearchQuery,
} from "@/lib/security/filters";
import { createCmsEntry, listCmsEntries } from "@/lib/cms/entries";

export const GET = withAdminApi(async (request) => {
  const { searchParams } = new URL(request.url);
  const typeRaw = searchParams.get("type");
  const statusRaw = searchParams.get("status");
  const result = await listCmsEntries({
    type: typeRaw ? assertCmsType(typeRaw) : undefined,
    status: assertOptionalCmsStatus(statusRaw) ?? "all",
    q: sanitizeSearchQuery(searchParams.get("q")),
    limit: Number(searchParams.get("limit") ?? 50),
    offset: Number(searchParams.get("offset") ?? 0),
  });
  return Response.json(result);
});

export const POST = withAdminApi(async (request) => {
  await requirePermission("cms.write");
  const body = await request.json();
  if (!body?.type || !body?.title) {
    throw new AuthError("type and title are required", 400);
  }
  const entry = await createCmsEntry({
    type: assertCmsType(String(body.type)),
    slug: String(body.slug || body.title),
    title: String(body.title),
    status: body.status,
    excerpt: body.excerpt ?? null,
    body: body.body ?? {},
    metadata: body.metadata ?? {},
    cover_media_id: body.cover_media_id ?? null,
    category_id: body.category_id ?? null,
    published_at: body.published_at ?? null,
  });
  return Response.json({ item: entry }, { status: 201 });
});
