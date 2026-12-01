import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/rbac";
import { publicPathForEntry } from "@/lib/cms/paths";
import type { CmsEntryInput, CmsListQuery } from "@/lib/cms/types";
import { createClient } from "@/lib/supabase/server";
import type { CmsEntry, Database } from "@/lib/supabase/database.types";

function revalidatePublicForEntry(entry: Pick<CmsEntry, "type" | "slug" | "metadata">) {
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

  if (query.type) q = q.eq("type", query.type);
  if (query.status && query.status !== "all") q = q.eq("status", query.status);
  if (query.q?.trim()) {
    const term = `%${query.q.trim()}%`;
    q = q.or(`title.ilike.${term},slug.ilike.${term},excerpt.ilike.${term}`);
  }

  const { data, error, count } = await q;
  if (error) throw error;
  return { items: (data ?? []) as CmsEntry[], count: count ?? 0 };
}

export async function getCmsEntry(id: string) {
  await requirePermission("cms.read");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_entries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as CmsEntry | null;
}

export async function createCmsEntry(input: CmsEntryInput) {
  const session = await requirePermission("cms.write");
  const supabase = await createClient();

  const slug = slugify(input.slug || input.title);
  if (!slug) throw new Error("Slug is required");

  const status = input.status ?? "draft";
  const row = {
    type: input.type,
    slug,
    title: input.title.trim(),
    status,
    excerpt: input.excerpt ?? null,
    body: input.body ?? {},
    metadata: input.metadata ?? {},
    cover_media_id: input.cover_media_id ?? null,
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

export async function updateCmsEntry(id: string, input: Partial<CmsEntryInput>) {
  const session = await requirePermission("cms.write");
  if (input.status === "published") {
    await requirePermission("cms.publish");
  }

  const supabase = await createClient();
  const patch: Database["public"]["Tables"]["cms_entries"]["Update"] = {
    updated_by: session.userId,
  };

  if (input.type !== undefined) patch.type = input.type;
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.status !== undefined) {
    patch.status = input.status;
    if (input.status === "published") {
      patch.published_at = input.published_at ?? new Date().toISOString();
    }
  }
  if (input.excerpt !== undefined) patch.excerpt = input.excerpt;
  if (input.body !== undefined) patch.body = input.body;
  if (input.metadata !== undefined) patch.metadata = input.metadata;
  if (input.cover_media_id !== undefined) {
    patch.cover_media_id = input.cover_media_id;
  }

  const { data, error } = await supabase
    .from("cms_entries")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.update",
    entity_type: "cms_entries",
    entity_id: id,
    meta: { fields: Object.keys(input) },
  });

  revalidatePublicForEntry(data as CmsEntry);

  return data as CmsEntry;
}

export async function deleteCmsEntry(id: string) {
  const session = await requirePermission("cms.delete");
  const supabase = await createClient();
  const existing = await getCmsEntry(id);
  const { error } = await supabase.from("cms_entries").delete().eq("id", id);
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.delete",
    entity_type: "cms_entries",
    entity_id: id,
    meta: {},
  });

  if (existing) revalidatePublicForEntry(existing);
}
