import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  createCmsEntry,
  listCmsEntries,
  updateCmsEntry,
} from "@/lib/cms/entries";
import { cleanBlock } from "@/lib/cms/block-specs";
import { contentKeyForBlockPage } from "@/lib/cms/paths";
import type { CmsEntryInput } from "@/lib/cms/types";
import { pageContent, type Block } from "@/lib/content";
import { sections } from "@/lib/site";
import { withAdminApi } from "@/lib/security/api";
import { assertCmsType } from "@/lib/security/filters";
import type { CmsEntry } from "@/lib/supabase/database.types";

/**
 * The sections of one page (text, results, photo slideshow...) in one request.
 * Used by the live website editor: click a group of sections, change it, save once.
 *
 * Pages written in the code (lib/content.ts) are saved as a CMS "block_page"
 * entry for the same page, which wins on the website.
 */

function parseKey(value: string | null) {
  const v = value ?? "";
  if (!/^[a-z0-9-]{1,80}\/[a-z0-9-]{1,80}$/.test(v)) {
    throw new AuthError("Invalid page", 400);
  }
  // School pages show the live Programs list, which is edited in Programs.
  if (v.startsWith("academics/")) {
    throw new AuthError("Programs are edited in the Programs area.", 400);
  }
  return v;
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function findEntry(key: string): Promise<CmsEntry | null> {
  const matches: CmsEntry[] = [];
  for (const type of ["block_page", "page"]) {
    const { items } = await listCmsEntries({
      type: assertCmsType(type),
      status: "all",
      limit: 200,
    });
    for (const item of items) {
      if (contentKeyForBlockPage(item.slug, item.metadata) === key) {
        matches.push(item);
      }
    }
  }
  return matches.find((m) => m.status === "published") ?? matches[0] ?? null;
}

function blocksOf(entry: CmsEntry | null): Block[] | undefined {
  if (!entry) return undefined;
  const blocks = asObject(entry.body).blocks;
  return Array.isArray(blocks) ? (blocks as Block[]) : undefined;
}

function pageTitle(key: string) {
  const [section, slug] = key.split("/");
  return (
    sections.find((s) => s.slug === section)?.pages.find((p) => p.slug === slug)
      ?.title ?? key
  );
}

export const GET = withAdminApi(async (request) => {
  await requirePermission("cms.read");
  const key = parseKey(new URL(request.url).searchParams.get("key"));

  const entry = await findEntry(key);
  const original = pageContent[key];
  const blocks = blocksOf(entry) ?? original;
  if (!blocks) throw new AuthError("Page not found", 404);

  return Response.json({ blocks, hasEntry: Boolean(entry) });
});

export const PUT = withAdminApi(async (request) => {
  await requirePermission("cms.write");
  const input = await request.json();
  const key = parseKey(String(input?.key ?? ""));

  const raw = Array.isArray(input?.blocks) ? input.blocks.slice(0, 60) : [];
  const blocks = raw.map(cleanBlock).filter((b: Block | null): b is Block => b !== null);
  if (blocks.length === 0) {
    throw new AuthError("The page needs at least one section.", 400);
  }

  const entry = await findEntry(key);
  const original = pageContent[key];
  if (!entry && !original) throw new AuthError("Page not found", 404);

  if (entry) {
    const body = { ...asObject(entry.body), blocks } as unknown as CmsEntryInput["body"];
    await updateCmsEntry(entry.id, {
      body,
      // Keep its publish date; only make it live if it was not.
      ...(entry.status !== "published" ? { status: "published" as const } : {}),
    });
  } else {
    await createCmsEntry({
      type: assertCmsType("block_page"),
      slug: key,
      title: pageTitle(key),
      status: "published",
      body: { blocks } as unknown as CmsEntryInput["body"],
      metadata: { contentKey: key },
    });
  }

  return Response.json({ ok: true });
});
