import type { CmsType } from "@/lib/cms/types";

/** Where a CMS entry appears on the public site. */
export function publicPathForEntry(type: string, slug: string, metadata?: unknown) {
  const meta =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>)
      : {};

  if (typeof meta.path === "string" && meta.path.startsWith("/")) {
    return meta.path.includes("#") ? meta.path : `${meta.path}#${slug}`;
  }

  switch (type as CmsType | string) {
    case "news":
    case "post":
      return `/news#${slug}`;
    case "event":
      return `/student-life/events#${slug}`;
    case "research":
      return `/research#${slug}`;
    case "page":
    case "block_page": {
      const key =
        typeof meta.contentKey === "string"
          ? meta.contentKey
          : slug.includes("/")
            ? slug
            : null;
      if (key) return `/${key}`;
      return `/news#${slug}`;
    }
    default:
      return `/news#${slug}`;
  }
}

export function contentKeyForBlockPage(slug: string, metadata?: unknown) {
  const meta =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>)
      : {};
  if (typeof meta.contentKey === "string") return meta.contentKey;
  if (slug.includes("/")) return slug;
  return null;
}
