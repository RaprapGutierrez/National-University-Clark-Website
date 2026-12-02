import { AuthError } from "@/lib/auth/rbac";
import { CMS_TYPES, type CmsStatus, type CmsType } from "@/lib/cms/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CMS_STATUS = new Set<CmsStatus>(["draft", "published", "archived"]);

/**
 * Escape a value for safe use inside a PostgREST `ilike` filter fragment.
 * Prevents filter injection via commas, parentheses, dots, quotes, etc.
 * Also escapes LIKE wildcards so user input is treated literally.
 */
export function escapePostgrestIlike(raw: string, maxLen = 80): string {
  const cleaned = raw
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);

  // Escape LIKE wildcards first, then PostgREST quoting rules.
  const forLike = cleaned
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");

  const quoted = forLike.replace(/"/g, '""');
  return `"%${quoted}%"`;
}

/** Build a safe multi-column ilike OR clause. */
export function ilikeOr(columns: string[], search: string): string | null {
  const term = search.trim();
  if (!term) return null;
  if (!columns.every((c) => /^[a-z_][a-z0-9_]*$/i.test(c))) {
    throw new AuthError("Invalid filter", 400);
  }
  const value = escapePostgrestIlike(term);
  return columns.map((col) => `${col}.ilike.${value}`).join(",");
}

export function assertUuid(id: string, label = "id"): string {
  const value = String(id ?? "").trim();
  if (!UUID_RE.test(value)) {
    throw new AuthError(`Invalid ${label}`, 400);
  }
  return value;
}

export function assertCmsType(type: string): CmsType {
  const value = String(type ?? "").trim();
  if (!(CMS_TYPES as readonly string[]).includes(value)) {
    throw new AuthError("Invalid content type", 400);
  }
  return value as CmsType;
}

export function assertCmsStatus(status: string): CmsStatus {
  const value = String(status ?? "").trim() as CmsStatus;
  if (!CMS_STATUS.has(value)) {
    throw new AuthError("Invalid status", 400);
  }
  return value;
}

export function assertOptionalCmsStatus(
  status: string | null | undefined,
): CmsStatus | "all" | undefined {
  if (status == null || status === "" || status === "all") return status === "all" ? "all" : undefined;
  return assertCmsStatus(status);
}

/** Bound + strip control chars from free-text search boxes. */
export function sanitizeSearchQuery(raw: string | null | undefined, maxLen = 80) {
  if (!raw) return undefined;
  const value = raw
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
  return value || undefined;
}
