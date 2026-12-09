import type { Block } from "@/lib/content";
import type { EventPost } from "@/lib/events";
import { contentKeyForBlockPage } from "@/lib/cms/paths";
import type { CmsEntry, Json } from "@/lib/supabase/database.types";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type StoryBody = {
  tag?: string;
  date?: string;
  venue?: string;
  start?: string;
  end?: string;
  paragraphs?: string[];
  body?: string[];
  images?: { src: string; alt: string }[];
  gallery?: EventPost["gallery"];
  links?: { label: string; href: string }[];
  video?: string;
  videoSrc?: string;
  hashtags?: string[];
  credits?: string[];
};

function asObject(value: Json | null | undefined): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0,
  );
}

export function entryToEventPost(entry: CmsEntry): EventPost {
  const body = asObject(entry.body) as StoryBody;
  const paragraphs =
    asStringArray(body.paragraphs).length > 0
      ? asStringArray(body.paragraphs)
      : asStringArray(body.body);
  const excerpt = entry.excerpt?.trim();

  return {
    slug: entry.slug,
    title: entry.title,
    tag: (body.tag || "Campus").trim() || "Campus",
    date: body.date || undefined,
    venue: body.venue || undefined,
    start: body.start || undefined,
    end: body.end || undefined,
    body:
      paragraphs.length > 0
        ? paragraphs
        : excerpt
          ? [excerpt]
          : ["Details coming soon."],
    images: Array.isArray(body.images)
      ? body.images.filter((img): img is { src: string; alt: string } =>
          Boolean(img && typeof img.src === "string"),
        )
      : undefined,
    gallery: body.gallery,
    links: body.links,
    video: body.video,
    videoSrc: body.videoSrc,
    hashtags: body.hashtags,
    credits: body.credits,
  };
}

const PUBLIC_TYPES = new Set([
  "news",
  "post",
  "event",
  "research",
  "page",
  "block_page",
]);

async function fetchPublished(type: string): Promise<CmsEntry[]> {
  if (!hasSupabaseConfig()) return [];
  if (!PUBLIC_TYPES.has(type)) return [];
  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();
    // nowIso is server-generated ISO-8601 — safe in PostgREST filters.
    const { data, error } = await supabase
      .from("cms_entries")
      .select("*")
      .eq("type", type)
      .eq("status", "published")
      // Honor scheduled publish: future published_at stays hidden until due.
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .order("published_at", { ascending: false, nullsFirst: false });
    if (error) {
      console.error("CMS fetch failed", type, error.message);
      return [];
    }
    return (data ?? []) as CmsEntry[];
  } catch (error) {
    console.error("CMS fetch error", type, error);
    return [];
  }
}

/** CMS entries win on matching slug; remaining static items keep order after. */
export function mergeStoryLists(
  staticItems: EventPost[],
  cmsItems: EventPost[],
): EventPost[] {
  const staticSlugs = new Set(staticItems.map((i) => i.slug));
  const edited = new Map(
    cmsItems.filter((i) => staticSlugs.has(i.slug)).map((i) => [i.slug, i]),
  );
  const brandNew = cmsItems.filter((i) => !staticSlugs.has(i.slug));
  return [...brandNew, ...staticItems.map((i) => edited.get(i.slug) ?? i)];
}

export async function getPublishedNews(staticNews: EventPost[]) {
  const entries = await fetchPublished("news");
  const posts = await fetchPublished("post");
  const cms = [...entries, ...posts].map(entryToEventPost);
  return mergeStoryLists(staticNews, cms);
}

export async function getPublishedEvents(staticEvents: EventPost[]) {
  const entries = await fetchPublished("event");
  const cms = entries.map(entryToEventPost);
  return mergeStoryLists(staticEvents, cms);
}

export async function getPublishedResearch(staticUpdates: EventPost[]) {
  const entries = await fetchPublished("research");
  return mergeStoryLists(staticUpdates, entries.map(entryToEventPost));
}

export async function getPublishedBlocks(
  contentKey: string,
  fallback: Block[] | undefined,
): Promise<Block[] | undefined> {
  if (!hasSupabaseConfig()) return fallback;

  try {
    const supabase = await createClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("cms_entries")
      .select("*")
      .eq("status", "published")
      .in("type", ["block_page", "page"])
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .order("published_at", { ascending: false, nullsFirst: false });

    if (error || !data?.length) return fallback;

    for (const entry of data as CmsEntry[]) {
      const key = contentKeyForBlockPage(entry.slug, entry.metadata);
      if (key !== contentKey) continue;
      const body = asObject(entry.body);
      const blocks = body.blocks;
      if (Array.isArray(blocks)) return blocks as Block[];
    }
  } catch (error) {
    console.error("CMS blocks fetch error", error);
  }

  return fallback;
}
