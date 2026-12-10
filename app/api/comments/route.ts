import { AuthError, jsonAuthError } from "@/lib/auth/rbac";
import {
  createPublicComment,
  listApprovedComments,
  listApprovedCommentsBySlug,
} from "@/lib/cms/comments";
import { applySecurityHeaders } from "@/lib/security/headers";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";
import { assertUuid, sanitizeSearchQuery } from "@/lib/security/filters";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("entryId");
    const slug = sanitizeSearchQuery(searchParams.get("slug"), 120);
    const type = searchParams.get("type") || undefined;

    if (entryId) {
      const items = await listApprovedComments(assertUuid(entryId));
      const res = Response.json({ entryId, items });
      applySecurityHeaders(res);
      return res;
    }

    if (slug) {
      const result = await listApprovedCommentsBySlug(slug, type);
      const res = Response.json(result);
      applySecurityHeaders(res);
      return res;
    }

    throw new AuthError("entryId or slug is required", 400);
  } catch (error) {
    const res = jsonAuthError(error);
    applySecurityHeaders(res);
    return res;
  }
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit({
      key: `comments:${clientIp(request)}`,
      limit: 8,
      windowMs: 10 * 60_000,
    });
    if (!limited.ok) {
      throw new AuthError("Too many comments. Try again later.", 429);
    }

    const body = await request.json();
    const item = await createPublicComment({
      entryId: String(body.entryId ?? ""),
      authorName: String(body.authorName ?? ""),
      authorEmail: body.authorEmail ? String(body.authorEmail) : null,
      body: String(body.body ?? ""),
      ip: clientIp(request),
    });

    const res = Response.json(
      {
        ok: true,
        item,
        message:
          item.status === "pending"
            ? "Thanks — your comment is waiting for review."
            : "Comment posted.",
      },
      { status: 201 },
    );
    applySecurityHeaders(res);
    return res;
  } catch (error) {
    const res = jsonAuthError(error);
    applySecurityHeaders(res);
    if (error instanceof AuthError && error.status === 429) {
      res.headers.set("Retry-After", "60");
    }
    return res;
  }
}
