import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { assertUuid } from "@/lib/security/filters";
import {
  sanitizeCmsBody,
  sanitizeCmsMetadata,
  sanitizePlainText,
} from "@/lib/security/sanitize";
import type { CmsEntry, CmsStatus, Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { publicPathForEntry } from "@/lib/cms/paths";

export type CmsRevision = {
  id: string;
  entry_id: string;
  revision_number: number;
  snapshot: Json;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

function snapshotFromEntry(entry: CmsEntry) {
  return {
    type: entry.type,
    slug: entry.slug,
    title: entry.title,
    status: entry.status,
    excerpt: entry.excerpt,
    body: entry.body,
    metadata: entry.metadata,
    cover_media_id: entry.cover_media_id,
    category_id: entry.category_id,
    published_at: entry.published_at,
  };
}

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
}

export async function snapshotEntryRevision(
  entry: CmsEntry,
  actorId: string,
  note?: string,
) {
  const supabase = await createClient();
  const { data: latest } = await supabase
    .from("cms_revisions")
    .select("revision_number")
    .eq("entry_id", entry.id)
    .order("revision_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const revision_number = (latest?.revision_number ?? 0) + 1;
  const { error } = await supabase.from("cms_revisions").insert({
    entry_id: entry.id,
    revision_number,
    snapshot: snapshotFromEntry(entry) as Json,
    note: note ? sanitizePlainText(note, 200) : null,
    created_by: actorId,
  });
  if (error) {
    // Table may not exist until migration is applied — do not block saves.
    console.error("cms revision snapshot failed", error.message);
  }
}

export async function listRevisions(entryId: string) {
  await requirePermission("cms.read");
  const safeId = assertUuid(entryId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_revisions")
    .select("*")
    .eq("entry_id", safeId)
    .order("revision_number", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as CmsRevision[];
}

export async function restoreRevision(entryId: string, revisionId: string) {
  const session = await requirePermission("cms.write");
  const safeEntry = assertUuid(entryId);
  const safeRev = assertUuid(revisionId, "revision_id");
  const supabase = await createClient();

  const { data: revision, error } = await supabase
    .from("cms_revisions")
    .select("*")
    .eq("id", safeRev)
    .eq("entry_id", safeEntry)
    .maybeSingle();
  if (error) throw error;
  if (!revision) throw new AuthError("Revision not found", 404);

  const snap =
    revision.snapshot && typeof revision.snapshot === "object"
      ? (revision.snapshot as Record<string, unknown>)
      : null;
  if (!snap) throw new AuthError("Invalid revision snapshot", 400);

  const { data: current, error: currentError } = await supabase
    .from("cms_entries")
    .select("*")
    .eq("id", safeEntry)
    .maybeSingle();
  if (currentError) throw currentError;
  if (!current) throw new AuthError("Entry not found", 404);

  await snapshotEntryRevision(
    current as CmsEntry,
    session.userId,
    `Before restore of revision ${revision.revision_number}`,
  );

  if (snap.status === "published") {
    await requirePermission("cms.publish");
  }

  const { data: restored, error: updateError } = await supabase
    .from("cms_entries")
    .update({
      type: String(snap.type ?? current.type),
      slug: String(snap.slug ?? current.slug),
      title: sanitizePlainText(String(snap.title ?? current.title), 300),
      status: (snap.status as CmsStatus) ?? current.status,
      excerpt:
        snap.excerpt == null
          ? null
          : sanitizePlainText(String(snap.excerpt), 500),
      body: sanitizeCmsBody(snap.body ?? {}) as CmsEntry["body"],
      metadata: sanitizeCmsMetadata(snap.metadata ?? {}) as Json,
      cover_media_id: (snap.cover_media_id as string | null) ?? null,
      category_id: (snap.category_id as string | null) ?? null,
      published_at: (snap.published_at as string | null) ?? null,
      updated_by: session.userId,
    })
    .eq("id", safeEntry)
    .select("*")
    .single();
  if (updateError) throw updateError;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "cms.restore_revision",
    entity_type: "cms_entries",
    entity_id: safeEntry,
    meta: {
      revision_id: safeRev,
      revision_number: revision.revision_number,
    },
  });

  revalidatePublicForEntry(restored as CmsEntry);
  return restored as CmsEntry;
}
