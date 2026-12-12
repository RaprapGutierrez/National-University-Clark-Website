import { revalidatePath } from "next/cache";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { isSafeHref } from "@/lib/cms/site-schema";
import {
  defaultEditableMenu,
  defaultMenu,
  resolveMenu,
  type EditableMenu,
  type MenuEntry,
  type MenuGroupEdit,
  type MenuLink,
  type MenuMain,
  type ResolvedMenu,
} from "@/lib/nav-menu";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * The menu bar of the website. Staff change it in /admin/menu.
 * Saved in the site_content table under the key "site-menu". If nothing is
 * saved (or it can not be read), the menu written in lib/nav-menu.ts is used,
 * so the site never ends up without a menu.
 */
const KEY = "site-menu";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  return createClient();
}

function s(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function href(value: unknown) {
  const v = s(value, 300);
  return v && isSafeHref(v) ? v : "";
}

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function list(value: unknown, max: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : [];
}

function links(value: unknown, max: number): MenuLink[] {
  return list(value, max)
    .map((l) => ({ label: s(rec(l).label, 60), href: href(rec(l).href) }))
    .filter((l) => l.label && l.href);
}

/** Takes anything and returns a clean menu, or null when there is no main item. */
export function cleanMenu(input: unknown): EditableMenu | null {
  const raw = rec(input);

  const main: MenuMain[] = list(raw.main, 8)
    .map((m) => {
      const mm = rec(m);
      const groups: MenuGroupEdit[] = list(mm.groups, 8)
        .map((g) => {
          const gg = rec(g);
          const items: MenuEntry[] = list(gg.items, 20)
            .map((i) => ({
              label: s(rec(i).label, 80),
              href: href(rec(i).href),
              sub: s(rec(i).sub, 120),
            }))
            .filter((i) => i.label && i.href);
          return { title: s(gg.title, 60), href: href(gg.href), items };
        })
        .filter((g) => g.title || g.items.length > 0);
      return { title: s(mm.title, 40), href: href(mm.href), groups };
    })
    .filter((m) => m.title && m.href);

  if (main.length === 0) return null;
  return { main, extra: links(raw.extra, 10), utility: links(raw.utility, 10) };
}

/** For the public site (used by app/layout.tsx). */
export async function getSiteMenu(): Promise<ResolvedMenu> {
  if (!hasSupabaseConfig()) return defaultMenu;
  try {
    const supabase = await db();
    const { data, error } = await supabase
      .from("site_content")
      .select("value")
      .eq("key", KEY)
      .maybeSingle();
    if (error || !data) return defaultMenu;
    const menu = cleanMenu(data.value);
    return menu ? resolveMenu(menu) : defaultMenu;
  } catch (error) {
    console.error("Site menu fetch error", error);
    return defaultMenu;
  }
}

/** For the menu editor. */
export async function readMenuForEditor() {
  await requirePermission("cms.read");
  const supabase = await db();
  const { data, error } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", KEY)
    .maybeSingle();
  if (error) throw error;
  const saved = data ? cleanMenu(data.value) : null;
  return { menu: saved ?? defaultEditableMenu(), customized: Boolean(saved) };
}

export async function saveMenu(input: unknown) {
  const session = await requirePermission("cms.write");
  const menu = cleanMenu(input);
  if (!menu) throw new AuthError("Add at least one item to the main menu", 400);

  const supabase = await db();
  const { error } = await supabase
    .from("site_content")
    .upsert(
      { key: KEY, value: menu, updated_by: session.userId },
      { onConflict: "key" },
    );
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "menu.update",
    entity_type: "site_content",
    entity_id: KEY,
    meta: { main: menu.main.length },
  });

  revalidatePath("/", "layout");
  return menu;
}

/** Goes back to the menu written in the code. */
export async function resetMenu() {
  const session = await requirePermission("cms.write");
  const supabase = await db();
  const { error } = await supabase.from("site_content").delete().eq("key", KEY);
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "menu.reset",
    entity_type: "site_content",
    entity_id: KEY,
    meta: {},
  });

  revalidatePath("/", "layout");
  return defaultEditableMenu();
}
