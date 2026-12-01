import {
  AuthError,
  jsonAuthError,
  requirePermission,
} from "@/lib/auth/rbac";
import { createCmsEntry, listCmsEntries } from "@/lib/cms/entries";
import type { CmsStatus } from "@/lib/cms/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await listCmsEntries({
      type: searchParams.get("type") ?? undefined,
      status: (searchParams.get("status") as CmsStatus | "all" | null) ?? "all",
      q: searchParams.get("q") ?? undefined,
      limit: Number(searchParams.get("limit") ?? 50),
      offset: Number(searchParams.get("offset") ?? 0),
    });
    return Response.json(result);
  } catch (error) {
    return jsonAuthError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("cms.write");
    const body = await request.json();
    if (!body?.type || !body?.title) {
      throw new AuthError("type and title are required", 400);
    }
    const entry = await createCmsEntry({
      type: String(body.type),
      slug: String(body.slug || body.title),
      title: String(body.title),
      status: body.status,
      excerpt: body.excerpt ?? null,
      body: body.body ?? {},
      metadata: body.metadata ?? {},
      cover_media_id: body.cover_media_id ?? null,
      published_at: body.published_at ?? null,
    });
    return Response.json({ item: entry }, { status: 201 });
  } catch (error) {
    return jsonAuthError(error);
  }
}
