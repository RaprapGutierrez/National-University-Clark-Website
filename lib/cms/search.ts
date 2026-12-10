import { publicPathForEntry } from "@/lib/cms/paths";
import { sanitizeSearchQuery, ilikeOr } from "@/lib/security/filters";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { news as staticNews } from "@/lib/news";
import { events as staticEvents } from "@/lib/events";
import { researchUpdates } from "@/lib/research";

export type SearchHit = {
  title: string;
  excerpt: string | null;
  href: string;
  kind: string;
  source: "cms" | "static";
};

function kindLabel(type: string) {
  if (type === "event") return "Event";
  if (type === "research") return "Research";
  if (type === "page" || type === "block_page") return "Page";
  return "News";
}

export async function searchPublicContent(
  rawQuery: string | null | undefined,
  limit = 24,
): Promise<{ q: string; items: SearchHit[] }> {
  const q = sanitizeSearchQuery(rawQuery, 100) ?? "";
  if (!q || q.length < 2) {
    return { q, items: [] };
  }

  const items: SearchHit[] = [];
  const seen = new Set<string>();
  const needle = q.toLowerCase();

  if (hasSupabaseConfig()) {
    try {
      const supabase = await createClient();
      const nowIso = new Date().toISOString();
      const clause = ilikeOr(["title", "slug", "excerpt"], q);
      if (clause) {
        const { data, error } = await supabase
          .from("cms_entries")
          .select("type, slug, title, excerpt, metadata, status, published_at")
          .eq("status", "published")
          .or(`published_at.is.null,published_at.lte.${nowIso}`)
          .or(clause)
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(limit);
        if (!error && data) {
          for (const row of data) {
            const href = publicPathForEntry(row.type, row.slug, row.metadata);
            if (seen.has(href)) continue;
            seen.add(href);
            items.push({
              title: row.title,
              excerpt: row.excerpt,
              href,
              kind: kindLabel(row.type),
              source: "cms",
            });
          }
        }
      }
    } catch (error) {
      console.error("Public search failed", error);
    }
  }

  if (items.length < limit) {
    for (const story of staticNews) {
      if (items.length >= limit) break;
      const hay = `${story.title} ${story.tag ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) continue;
      const href = `/news#${story.slug}`;
      if (seen.has(href)) continue;
      seen.add(href);
      items.push({
        title: story.title,
        excerpt: story.body?.[0] ?? null,
        href,
        kind: "News",
        source: "static",
      });
    }
    for (const event of staticEvents) {
      if (items.length >= limit) break;
      const hay = `${event.title} ${event.tag ?? ""} ${event.venue ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) continue;
      const href = `/student-life/events#${event.slug}`;
      if (seen.has(href)) continue;
      seen.add(href);
      items.push({
        title: event.title,
        excerpt: event.body?.[0] ?? null,
        href,
        kind: "Event",
        source: "static",
      });
    }
    for (const story of researchUpdates) {
      if (items.length >= limit) break;
      const hay = `${story.title} ${story.tag ?? ""}`.toLowerCase();
      if (!hay.includes(needle)) continue;
      const href = `/research#${story.slug}`;
      if (seen.has(href)) continue;
      seen.add(href);
      items.push({
        title: story.title,
        excerpt: story.body?.[0] ?? null,
        href,
        kind: "Research",
        source: "static",
      });
    }
  }

  return { q, items };
}
