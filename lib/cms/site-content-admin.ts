import { requirePermission } from "@/lib/auth/rbac";
import { SITE_SECTIONS, withDefaults } from "@/lib/cms/site-schema";
import { createClient } from "@/lib/supabase/server";

/**
 * For the website editor: the values of EVERY section in one request,
 * so the live view can tell which section a clicked text belongs to.
 */
export async function readAllSiteContentForEditor() {
  await requirePermission("cms.read");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;
  const { data, error } = await supabase.from("site_content").select("key, value");
  if (error) throw error;

  const rows = new Map<string, unknown>(
    ((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]),
  );

  const items: Record<string, { values: Record<string, unknown>; customized: boolean }> = {};
  for (const section of SITE_SECTIONS) {
    items[section.id] = {
      values: withDefaults(section, rows.get(section.id)),
      customized: rows.has(section.id),
    };
  }
  return { items };
}
