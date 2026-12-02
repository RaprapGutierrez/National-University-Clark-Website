import { requirePermission } from "@/lib/auth/rbac";
import {
  assertUuid,
  ilikeOr,
  sanitizeSearchQuery,
} from "@/lib/security/filters";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { sniffMime } from "@/lib/security/upload-sniff";
import { createClient } from "@/lib/supabase/server";
import type {
  Database,
  Json,
  MediaAsset,
} from "@/lib/supabase/database.types";

export const MEDIA_BUCKET = "media";

// SVG intentionally blocked — inline SVG can carry script (defacement/XSS).
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "application/pdf",
  "video/mp4",
  "video/webm",
]);

const MAX_BYTES = 20 * 1024 * 1024;

const EXT_FOR_MIME: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
  "image/avif": [".avif"],
  "application/pdf": [".pdf"],
  "video/mp4": [".mp4"],
  "video/webm": [".webm"],
};

function sanitizeFolder(folder: string) {
  return folder
    .replace(/\\/g, "/")
    .split("/")
    .map((p) => p.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-"))
    .filter(Boolean)
    .join("/");
}

function sanitizeFilename(name: string) {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  return cleaned || `file-${Date.now()}`;
}

export function publicMediaUrl(bucket: string, path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return path;
  return `${base}/storage/v1/object/public/${bucket}/${path}`;
}

export async function listMedia(options?: {
  folder?: string;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  await requirePermission("media.read");
  const supabase = await createClient();
  const limit = Math.min(Math.max(options?.limit ?? 60, 1), 200);
  const offset = Math.max(options?.offset ?? 0, 0);

  let q = supabase
    .from("media_assets")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (options?.folder) q = q.eq("folder", sanitizeFolder(options.folder));
  const search = sanitizeSearchQuery(options?.q);
  if (search) {
    const clause = ilikeOr(["filename", "alt", "path"], search);
    if (clause) q = q.or(clause);
  }

  const { data, error, count } = await q;
  if (error) throw error;
  return { items: (data ?? []) as MediaAsset[], count: count ?? 0 };
}

export async function uploadMedia(file: File, options?: {
  folder?: string;
  alt?: string;
}) {
  const session = await requirePermission("media.write");

  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type || "unknown"}`);
  }
  if (file.size > MAX_BYTES) {
    throw new Error("File exceeds 20MB limit");
  }

  const folder = sanitizeFolder(options?.folder ?? "");
  const filename = sanitizeFilename(file.name);
  const lowerName = filename.toLowerCase();
  const allowedExt = EXT_FOR_MIME[file.type] ?? [];
  if (
    allowedExt.length &&
    !allowedExt.some((ext) => lowerName.endsWith(ext))
  ) {
    throw new Error("File extension does not match file type");
  }

  const stamp = Date.now();
  const path = [folder, `${stamp}-${filename}`].filter(Boolean).join("/");

  const supabase = await createClient();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sniffed = sniffMime(bytes, file.type);
  if (!sniffed || !ALLOWED_MIME.has(sniffed)) {
    throw new Error("File contents do not match an allowed type");
  }

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, bytes, {
      contentType: sniffed,
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("media_assets")
    .insert({
      bucket: MEDIA_BUCKET,
      path,
      filename,
      mime_type: sniffed,
      size_bytes: file.size,
      alt: options?.alt
        ? sanitizePlainText(options.alt, 200) || null
        : null,
      folder,
      created_by: session.userId,
    })
    .select("*")
    .single();

  if (error) {
    await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    throw error;
  }

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "media.upload",
    entity_type: "media_assets",
    entity_id: data.id,
    meta: { path, mime_type: file.type, size_bytes: file.size },
  });

  return data as MediaAsset;
}

export async function updateMediaMeta(
  id: string,
  patch: { alt?: string | null; folder?: string },
) {
  const session = await requirePermission("media.write");
  const safeId = assertUuid(id);
  const supabase = await createClient();

  const updates: Database["public"]["Tables"]["media_assets"]["Update"] = {};
  if (patch.alt !== undefined) {
    updates.alt =
      patch.alt == null ? null : sanitizePlainText(patch.alt, 200) || null;
  }
  if (patch.folder !== undefined) updates.folder = sanitizeFolder(patch.folder);

  const { data, error } = await supabase
    .from("media_assets")
    .update(updates)
    .eq("id", safeId)
    .select("*")
    .single();
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "media.update",
    entity_type: "media_assets",
    entity_id: safeId,
    meta: updates as Json,
  });

  return data as MediaAsset;
}

export async function deleteMedia(id: string) {
  const session = await requirePermission("media.delete");
  const safeId = assertUuid(id);
  const supabase = await createClient();

  const { data: asset, error: fetchError } = await supabase
    .from("media_assets")
    .select("*")
    .eq("id", safeId)
    .maybeSingle();
  if (fetchError) throw fetchError;
  if (!asset) throw new Error("Media not found");

  // Only allow deletes from our configured media bucket (path traversal brake).
  if (asset.bucket !== MEDIA_BUCKET) {
    throw new Error("Invalid media bucket");
  }
  if (asset.path.includes("..") || asset.path.startsWith("/")) {
    throw new Error("Invalid media path");
  }

  const { error: storageError } = await supabase.storage
    .from(asset.bucket)
    .remove([asset.path]);
  if (storageError) throw storageError;

  const { error } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", safeId);
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "media.delete",
    entity_type: "media_assets",
    entity_id: safeId,
    meta: { path: asset.path },
  });
}
