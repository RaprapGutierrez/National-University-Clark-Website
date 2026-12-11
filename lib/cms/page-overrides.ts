import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { isSafeImage } from "@/lib/cms/site-schema";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * "Edit anything" layer of the website editor.
 *
 * Besides the ready-made sections, staff can click ANY text or photo on a page
 * and change it. The change is saved here as:
 *   texts:  the original words  ->  the new words
 *   images: the original photo  ->  the new photo
 * and is applied on the live page by components/PageOverrides.tsx.
 *
 * Stored in the same site_content table, with keys like "overrides-home",
 * "overrides-student-life--events" and "overrides-site" (header and footer,
 * which are the same on every page).
 */

export type PageOverrides = {
  texts: Record<string, string>;
  images: Record<string, string>;
};

export const EMPTY_OVERRIDES: PageOverrides = { texts: {}, images: {} };

/** The scope used for the header and footer that appear on every page. */
export const SITE_SCOPE = "*";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  return createClient();
}

export function normalizePath(input: unknown): string {
  const raw = typeof input === "string" ? input.split(/[?#]/)[0].trim() : "";
  if (raw === SITE_SCOPE) return SITE_SCOPE;
  if (
    !/^\/[A-Za-z0-9\-/]*$/.test(raw) ||
    raw.includes("//") ||
    raw.length > 120
  ) {
    throw new AuthError("Invalid page", 400);
  }
  const path = (raw.length > 1 ? raw.replace(/\/+$/, "") : raw).toLowerCase();
  if (
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/api" ||
    path.startsWith("/api/")
  ) {
    throw new AuthError("This page can’t be edited", 400);
  }
  // Schools and programs under /academics/ are edited in Programs, not here
  if (path.startsWith("/academics/")) {
    throw new AuthError("This page is edited in Programs", 400);
  }
  return path;
}

function keyFor(path: string) {
  if (path === SITE_SCOPE) return "overrides-site";
  if (path === "/") return "overrides-home";
  return `overrides-${path.slice(1).replace(/\//g, "--")}`;
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

function clean(input: unknown): PageOverrides {
  const raw =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const out: PageOverrides = { texts: {}, images: {} };

  const texts = raw.texts && typeof raw.texts === "object" ? raw.texts : {};
  for (const [k, v] of Object.entries(texts as Record<string, unknown>).slice(
    0,
    400,
  )) {
    if (typeof v !== "string") continue;
    const key = norm(k);
    // eslint-disable-next-line no-control-regex
    const value = v
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2000);
    if (key && key.length <= 600 && value && value !== key)
      out.texts[key] = value;
  }

  const images = raw.images && typeof raw.images === "object" ? raw.images : {};
  for (const [k, v] of Object.entries(images as Record<string, unknown>).slice(
    0,
    200,
  )) {
    if (typeof v !== "string") continue;
    const key = k.trim();
    const value = v.trim();
    if (
      key &&
      key.length <= 400 &&
      value.length <= 400 &&
      isSafeImage(value) &&
      value !== key
    ) {
      out.images[key] = value;
    }
  }
  return out;
}

async function readOne(path: string): Promise<PageOverrides> {
  const supabase = await db();
  const { data, error } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", keyFor(path))
    .maybeSingle();
  if (error) throw error;
  return clean(data?.value);
}

/** For the public site: this page's changes on top of the header and footer changes. */
export async function getPublicOverrides(path: string): Promise<PageOverrides> {
  if (!hasSupabaseConfig()) return EMPTY_OVERRIDES;
  try {
    const [site, page] = await Promise.all([
      readOne(SITE_SCOPE),
      path === SITE_SCOPE ? Promise.resolve(EMPTY_OVERRIDES) : readOne(path),
    ]);
    return {
      texts: { ...site.texts, ...page.texts },
      images: { ...site.images, ...page.images },
    };
  } catch (error) {
    console.error("Page overrides fetch error", error);
    return EMPTY_OVERRIDES;
  }
}

/** For the editor: the changes of this page and the changes of the header and footer. */
export async function readOverridesForEditor(path: string) {
  await requirePermission("cms.read");
  const [page, site] = await Promise.all([
    readOne(path),
    path === SITE_SCOPE
      ? Promise.resolve(EMPTY_OVERRIDES)
      : readOne(SITE_SCOPE),
  ]);
  return { page, site };
}

export async function saveOverrides(path: string, input: unknown) {
  const session = await requirePermission("cms.write");
  const value = clean(input);
  const supabase = await db();
  const key = keyFor(path);

  if (
    Object.keys(value.texts).length === 0 &&
    Object.keys(value.images).length === 0
  ) {
    const { error } = await supabase
      .from("site_content")
      .delete()
      .eq("key", key);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("site_content")
      .upsert(
        { key, value, updated_by: session.userId },
        { onConflict: "key" },
      );
    if (error) throw error;
  }

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "page-overrides.update",
    entity_type: "site_content",
    entity_id: key,
    meta: {
      texts: Object.keys(value.texts).length,
      images: Object.keys(value.images).length,
    },
  });
  return value;
}

export async function resetOverrides(path: string) {
  return saveOverrides(path, EMPTY_OVERRIDES);
}
