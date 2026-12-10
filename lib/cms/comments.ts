import { createHash } from "crypto";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { assertUuid } from "@/lib/security/filters";
import { sanitizePlainText } from "@/lib/security/sanitize";
import type {
  CmsComment,
  CommentStatus,
} from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/env";

const COMMENT_STATUSES = new Set<CommentStatus>([
  "pending",
  "approved",
  "rejected",
]);

function hashIp(ip: string) {
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

export async function listApprovedComments(entryId: string) {
  if (!hasSupabaseConfig()) return [] as CmsComment[];
  const safeId = assertUuid(entryId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_comments")
    .select("id, entry_id, author_name, body, status, created_at")
    .eq("entry_id", safeId)
    .eq("status", "approved")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as CmsComment[];
}

export async function listApprovedCommentsBySlug(
  slug: string,
  type?: string,
) {
  if (!hasSupabaseConfig()) {
    return { entryId: null as string | null, items: [] as CmsComment[] };
  }
  const supabase = await createClient();
  let q = supabase
    .from("cms_entries")
    .select("id")
    .eq("slug", slug)
    .eq("status", "published")
    .limit(1);
  if (type === "news") {
    q = q.in("type", ["news", "post"]);
  } else if (type) {
    q = q.eq("type", type);
  }
  const { data: entry, error } = await q.maybeSingle();
  if (error) throw error;
  if (!entry?.id) return { entryId: null, items: [] };
  const items = await listApprovedComments(entry.id);
  return { entryId: entry.id as string, items };
}

export async function createPublicComment(input: {
  entryId: string;
  authorName: string;
  authorEmail?: string | null;
  body: string;
  ip?: string;
}) {
  if (!hasSupabaseConfig()) {
    throw new AuthError("Comments are unavailable", 503);
  }

  const entryId = assertUuid(input.entryId, "entry_id");
  const authorName = sanitizePlainText(input.authorName, 80);
  const body = sanitizePlainText(input.body, 2000);
  const authorEmail = input.authorEmail
    ? sanitizePlainText(String(input.authorEmail), 120)
    : null;

  if (!authorName) throw new AuthError("Name is required", 400);
  if (!body || body.length < 3) {
    throw new AuthError("Comment is too short", 400);
  }

  const supabase = await createClient();
  const { data: entry, error: entryError } = await supabase
    .from("cms_entries")
    .select("id, status")
    .eq("id", entryId)
    .maybeSingle();
  if (entryError) throw entryError;
  if (!entry || entry.status !== "published") {
    throw new AuthError("Story not found", 404);
  }

  // Respect Administrator site setting: comments_held defaults true (pending).
  let holdForModeration = true;
  try {
    const { data: settings } = await supabase
      .from("site_content")
      .select("value")
      .eq("key", "site-settings")
      .maybeSingle();
    const value =
      settings?.value && typeof settings.value === "object"
        ? (settings.value as Record<string, unknown>)
        : {};
    if (value.commentsHeld === false) holdForModeration = false;
  } catch {
    // keep default hold
  }

  // Public RLS only allows inserting pending rows.
  const { data, error } = await supabase
    .from("cms_comments")
    .insert({
      entry_id: entryId,
      author_name: authorName,
      author_email: authorEmail,
      body,
      status: "pending",
      ip_hash: input.ip ? hashIp(input.ip) : null,
    })
    .select("id, status")
    .single();
  if (error) throw error;

  if (!holdForModeration && data?.id) {
    const admin = createAdminClient();
    const { data: approved, error: approveError } = await admin
      .from("cms_comments")
      .update({
        status: "approved",
        moderated_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .select("id, status")
      .single();
    if (approveError) throw approveError;
    return approved as Pick<CmsComment, "id" | "status">;
  }

  return data as Pick<CmsComment, "id" | "status">;
}

export async function listStaffComments(query: {
  status?: CommentStatus | "all";
  limit?: number;
}) {
  await requirePermission("cms.read");
  const supabase = await createClient();
  const limit = Math.min(Math.max(query.limit ?? 50, 1), 200);
  let q = supabase
    .from("cms_comments")
    .select(
      "id, entry_id, author_name, author_email, body, status, created_at, cms_entries(title, slug, type)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (query.status && query.status !== "all") {
    if (!COMMENT_STATUSES.has(query.status)) {
      throw new AuthError("Invalid status", 400);
    }
    q = q.eq("status", query.status);
  }

  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function moderateComment(
  id: string,
  status: CommentStatus,
) {
  const session = await requirePermission("cms.write");
  if (!COMMENT_STATUSES.has(status) || status === "pending") {
    throw new AuthError("Choose approved or rejected", 400);
  }
  const safeId = assertUuid(id);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_comments")
    .update({
      status,
      moderated_by: session.userId,
      moderated_at: new Date().toISOString(),
    })
    .eq("id", safeId)
    .select("*")
    .single();
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "comments.moderate",
    entity_type: "cms_comments",
    entity_id: safeId,
    meta: { status },
  });

  return data as CmsComment;
}
