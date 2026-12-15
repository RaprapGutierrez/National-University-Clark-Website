import { SITE_SECTIONS, withDefaults } from "@/lib/cms/site-schema";
import { mergeSiteDesign } from "@/lib/cms/site-design";
import { sectionRef, type SectionRef } from "@/lib/cms/site-design-refs";
import {
  getPublicDesign,
  normalizeDesignScope,
  SITE_DESIGN_SCOPE,
} from "@/lib/cms/site-design-store";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Public design data used by SiteDesignRenderer on the live website. */
export async function GET(request: Request) {
  let scope: string;
  try {
    scope = normalizeDesignScope(
      new URL(request.url).searchParams.get("path") ?? "/",
    );
  } catch {
    scope = "/";
  }

  const [pageDesign, siteDesign, refs] = await Promise.all([
    getPublicDesign(scope),
    scope === SITE_DESIGN_SCOPE
      ? Promise.resolve(null)
      : getPublicDesign(SITE_DESIGN_SCOPE),
    loadRefs(),
  ]);
  const design = siteDesign ? mergeSiteDesign(siteDesign, pageDesign) : pageDesign;
  return Response.json(
    { scope, design, refs },
    {
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=30, stale-while-revalidate=120",
      },
    },
  );
}

async function loadRefs(): Promise<SectionRef[]> {
  if (!hasSupabaseConfig())
    return SITE_SECTIONS.map((section) => sectionRef(section, section.defaults as Record<string, unknown>));

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("site_content").select("key, value");
    if (error) throw error;
    const rows = new Map<string, unknown>(
      ((data ?? []) as { key: string; value: unknown }[]).map((row) => [
        row.key,
        row.value,
      ]),
    );
    return SITE_SECTIONS.map((section) =>
      sectionRef(section, withDefaults(section, rows.get(section.id))),
    );
  } catch {
    return SITE_SECTIONS.map((section) => sectionRef(section, section.defaults as Record<string, unknown>));
  }
}
