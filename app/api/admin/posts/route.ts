import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  createCmsEntry,
  listCmsEntries,
  updateCmsEntry,
} from "@/lib/cms/entries";
import { entryToEventPost } from "@/lib/cms/public";
import { isSafeHref, isSafeImage } from "@/lib/cms/site-schema";
import type { CmsEntryInput } from "@/lib/cms/types";
import { events as staticEvents, type EventPost } from "@/lib/events";
import { news as staticNews } from "@/lib/news";
import { researchUpdates as staticResearch } from "@/lib/research";
import { withAdminApi } from "@/lib/security/api";
import { assertCmsType } from "@/lib/security/filters";
import type { CmsEntry } from "@/lib/supabase/database.types";

/**
 * One whole post (words + photos + links) in one request.
 * Used by the live website editor: click a post, change it, save once.
 *
 * Posts written in the code (lib/events.ts, lib/news.ts) are saved as a CMS
 * entry with the same address, and the CMS version wins on the website.
 */

type Kind = "event" | "news" | "research";

const TYPES: Record<Kind, string[]> = {
  event: ["event"],
  news: ["news", "post"],
  research: ["research"],
};

function parseKind(value: string | null): Kind {
  if (value === "event" || value === "news" || value === "research") return value;
  throw new AuthError("Invalid kind", 400);
}

function parseSlug(value: string | null) {
  const v = value ?? "";
  if (!/^[a-z0-9-]{1,120}$/.test(v)) throw new AuthError("Invalid slug", 400);
  return v;
}

function text(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim().slice(0, max);
}

async function findEntry(kind: Kind, slug: string): Promise<CmsEntry | null> {
  for (const type of TYPES[kind]) {
    const { items } = await listCmsEntries({
      type: assertCmsType(type),
      status: "all",
      limit: 200,
    });
    const hit = items.find((i) => i.slug === slug);
    if (hit) return hit;
  }
  return null;
}

function originalPost(kind: Kind, slug: string): EventPost | undefined {
  const list =
    kind === "event" ? staticEvents : kind === "news" ? staticNews : staticResearch;
  return list.find((p) => p.slug === slug);
}

/** Only the parts staff can change in the editor. Everything else is kept as it was. */
function cleanEdits(raw: unknown) {
  const r =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const title = text(r.title, 300);
  if (!title) throw new AuthError("A title is required", 400);

  const body = (Array.isArray(r.body) ? r.body : [])
    .map((v) => text(v, 3000))
    .filter(Boolean)
    .slice(0, 40);

  const images = (Array.isArray(r.images) ? r.images : [])
    .slice(0, 60)
    .flatMap((item) => {
      const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const src = text(rec.src, 400);
      if (!src || !isSafeImage(src)) return [];
      return [{ src, alt: text(rec.alt, 300) || title }];
    });

  const links = (Array.isArray(r.links) ? r.links : [])
    .slice(0, 12)
    .flatMap((item) => {
      const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const href = text(rec.href, 500);
      if (!href || !isSafeHref(href)) return [];
      return [{ label: text(rec.label, 120) || href, href }];
    });

  const video = text(r.video, 500);

  return {
    title,
    tag: text(r.tag, 60) || "Campus",
    date: text(r.date, 60) || undefined,
    venue: text(r.venue, 200) || undefined,
    body,
    images: images.length > 0 ? images : undefined,
    links: links.length > 0 ? links : undefined,
    video: /^https?:\/\//i.test(video) ? video : undefined,
  };
}

function toBody(p: EventPost) {
  return {
    tag: p.tag,
    date: p.date,
    venue: p.venue,
    start: p.start,
    end: p.end,
    paragraphs: p.body,
    images: p.images,
    gallery: p.gallery,
    links: p.links,
    video: p.video,
    videoSrc: p.videoSrc,
    hashtags: p.hashtags,
    credits: p.credits,
  };
}

export const GET = withAdminApi(async (request) => {
  await requirePermission("cms.read");
  const { searchParams } = new URL(request.url);
  const kind = parseKind(searchParams.get("kind"));
  const slug = parseSlug(searchParams.get("slug"));

  const entry = await findEntry(kind, slug);
  const original = originalPost(kind, slug);
  const post = entry ? entryToEventPost(entry) : original;
  if (!post) throw new AuthError("Post not found", 404);

  return Response.json({
    post,
    hasEntry: Boolean(entry),
    hasOriginal: Boolean(original),
  });
});

export const PUT = withAdminApi(async (request) => {
  await requirePermission("cms.write");
  const input = await request.json();
  const kind = parseKind(String(input?.kind ?? ""));
  const slug = parseSlug(String(input?.slug ?? ""));
  const edits = cleanEdits(input?.post);

  const entry = await findEntry(kind, slug);
  const base = entry ? entryToEventPost(entry) : originalPost(kind, slug);
  if (!base) throw new AuthError("Post not found", 404);

  const next: EventPost = { ...base, ...edits };
  const body = toBody(next) as unknown as CmsEntryInput["body"];
  const excerpt = next.body[0] ?? null;

  if (entry) {
    // Keep its publish date so the post stays where it is in the list.
    await updateCmsEntry(entry.id, {
      title: next.title,
      excerpt,
      body,
      ...(entry.status !== "published" ? { status: "published" as const } : {}),
    });
  } else {
    await createCmsEntry({
      type: assertCmsType(kind),
      slug,
      title: next.title,
      status: "published",
      excerpt,
      body,
      metadata: {},
    });
  }

  return Response.json({ ok: true });
});
