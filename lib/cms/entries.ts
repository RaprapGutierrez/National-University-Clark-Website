import { revalidatePath } from "next/cache";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { publicPathForEntry } from "@/lib/cms/paths";
import type { CmsEntryInput, CmsListQuery } from "@/lib/cms/types";
import {
  assertCmsStatus,
  assertCmsType,
  assertUuid,
  ilikeOr,
  sanitizeSearchQuery,
} from "@/lib/security/filters";
import {
  sanitizeCmsBody,
  sanitizeCmsMetadata,
  sanitizePlainText,
} from "@/lib/security/sanitize";
import { snapshotEntryRevision } from "@/lib/cms/revisions";
import { createClient } from "@/lib/supabase/server";
import type { CmsEntry, Database, Json } from "@/lib/supabase/database.types";

function revalidatePublicForEntry(
  entry: Pick<CmsEntry, "type" | "slug" | "metadata">,
) {
  if (entry.type === "research") {
    revalidatePath("/research");
    return;
  }
  const path = publicPathForEntry(entry.type, entry.slug, entry.metadata);
  const pathname = path.split("#")[0] || "/";
  revalidatePath(pathname);
  if (entry.type === "news" || entry.type === "post") revalidatePath("/news");
  if (entry.type === "event") revalidatePath("/student-life/events");
  if (entry.type === "page" || entry.type === "block_page") {
    revalidatePath(pathname);
  }
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function optionalUuid(value: string | null | undefined, label = "id") {
  if (value == null || value === "") return null;
  return assertUuid(value, label);
}

export async function listCmsEntries(query: CmsListQuery = {}) {
  await requirePermission("cms.read");
  const supabase = await createClient();
  const limit = Math.min(Math.max(query.limit ?? 50, 1), 200);
  const offset = Math.max(query.offset ?? 0, 0);

  let q = supabase
    .from("cms_entries")
    .select("*", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (query.type) q = q.eq("type", assertCmsType(query.type));
  if (query.status && query.status !== "all") {
    q = q.eq("status", assertCmsStatus(query.status));
  }

  const search = sanitizeSearchQuery(query.q);
  if (search) {
    const clause = ilikeOr(["title", "slug", "excerpt"], search);
    if (clause) q = q.or(clause);
  }

  const { data, error, count } = await q;
  if (error) throw error;
  return { items: (data ?? []) as CmsEntry[], count: count ?? 0 };
}

export async function getCmsEntry(id: string) {
  await requirePermission("cms.read");
  const safeId = assertUuid(id);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_entries")
    .select("*")
    .eq("id", safeId)
    .maybeSingle();
  if (error) throw error;
  return data as CmsEntry | null;
}

export async function createCmsEntry(input: CmsEntryInput) {
  const session = await requirePermission("cms.write");
  const supabase = await createClient();

  const type = assertCmsType(input.type);
  const status = input.status ? assertCmsStatus(input.status) : "draft";
  const slug = slugify(input.slug || input.title);
  if (!slug) throw new AuthError("Slug is required", 400);

  const row = {
    type,
    slug,
    title: sanitizePlainText(input.title, 300),
    status,
    excerpt:
      input.excerpt != null
        ? sanitizePlainText(String(input.excerpt), 500)
        : null,
    body: sanitizeCmsBody(input.body ?? {}) as CmsEntry["body"],
    metadata: sanitizeCmsMetadata(input.metadata ?? {}) as Json,
    cover_media_id: optionalUuid(input.cover_media_id, "cover_media_id"),
    category_id: optionalUuid(input.category_id ?? null, "category_id"),
    published_at:
      status === "published"
        ? (input.published_at ?? new Date().toISOString())
        : null,
    created_by: session.userId,
    updated_by: session.userId,
  };

  const { data, error } = await supabase
    .from("cms_entries")
    .insert(row)
    .select("*")
    .single();
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.create",
    entity_type: "cms_entries",
    entity_id: data.id,
    meta: { type: data.type, slug: data.slug },
  });

  if (status === "published") {
    revalidatePublicForEntry(data as CmsEntry);
  }

  return data as CmsEntry;
}

export async function updateCmsEntry(
  id: string,
  input: Partial<CmsEntryInput>,
) {
  const session = await requirePermission("cms.write");
  const safeId = assertUuid(id);
  if (input.status === "published") {
    await requirePermission("cms.publish");
  }

  const supabase = await createClient();

  const { data: existing, error: existingError } = await supabase
    .from("cms_entries")
    .select("*")
    .eq("id", safeId)
    .maybeSingle();
  if (existingError) throw existingError;
  if (!existing) throw new AuthError("Not found", 404);

  // Revision history: snapshot current state before applying edits.
  await snapshotEntryRevision(existing as CmsEntry, session.userId);

  const patch: Database["public"]["Tables"]["cms_entries"]["Update"] = {
    updated_by: session.userId,
  };

  if (input.type !== undefined) patch.type = assertCmsType(input.type);
  if (input.title !== undefined) {
    patch.title = sanitizePlainText(input.title, 300);
  }
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.status !== undefined) {
    patch.status = assertCmsStatus(input.status);
    if (input.status === "published") {
      patch.published_at = input.published_at ?? new Date().toISOString();
    } else if (input.status === "draft" || input.status === "archived") {
      if (input.published_at !== undefined) {
        patch.published_at = input.published_at;
      }
    }
  }
  if (input.published_at !== undefined && input.status === undefined) {
    patch.published_at = input.published_at;
  }
  if (input.excerpt !== undefined) {
    patch.excerpt =
      input.excerpt == null
        ? null
        : sanitizePlainText(String(input.excerpt), 500);
  }
  if (input.body !== undefined) {
    patch.body = sanitizeCmsBody(input.body) as CmsEntry["body"];
  }
  if (input.metadata !== undefined) {
    patch.metadata = sanitizeCmsMetadata(input.metadata) as Json;
  }
  if (input.cover_media_id !== undefined) {
    patch.cover_media_id = optionalUuid(input.cover_media_id, "cover_media_id");
  }
  if (input.category_id !== undefined) {
    patch.category_id = optionalUuid(input.category_id, "category_id");
  }

  const { data, error } = await supabase
    .from("cms_entries")
    .update(patch)
    .eq("id", safeId)
    .select("*")
    .single();
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.update",
    entity_type: "cms_entries",
    entity_id: safeId,
    meta: { fields: Object.keys(input) },
  });

  revalidatePublicForEntry(data as CmsEntry);

  return data as CmsEntry;
}

export async function deleteCmsEntry(id: string) {
  const session = await requirePermission("cms.delete");
  const safeId = assertUuid(id);
  const supabase = await createClient();
  const existing = await getCmsEntry(safeId);
  const { error } = await supabase
    .from("cms_entries")
    .delete()
    .eq("id", safeId);
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.delete",
    entity_type: "cms_entries",
    entity_id: safeId,
    meta: {},
  });

  if (existing) revalidatePublicForEntry(existing);
}
