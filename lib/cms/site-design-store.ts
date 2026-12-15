import { revalidatePath } from "next/cache";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  cleanSiteDesign,
  emptySiteDesign,
  type SiteDesign,
} from "@/lib/cms/site-design";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Drafts and published visual designs live in site_content, separate from the
 * text/photo values of each section. Nothing here deletes or rewrites content.
 */

export type DesignStage = "draft" | "published";
export const SITE_DESIGN_SCOPE = "*";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function db(): Promise<any> {
  return createClient();
}

export function normalizeDesignScope(input: unknown): string {
  const raw = typeof input === "string" ? input.split(/[?#]/)[0].trim() : "";
  if (raw === SITE_DESIGN_SCOPE) return raw;
  if (
    !/^\/[A-Za-z0-9\-/]*$/.test(raw) ||
    raw.includes("//") ||
    raw.length > 120
  ) {
    throw new AuthError("Invalid design scope", 400);
  }
  const path = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  if (
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/api" ||
    path.startsWith("/api/")
  ) {
    throw new AuthError("This page cannot be designed here", 400);
  }
  return path.toLowerCase();
}

function keyFor(scope: string, stage: DesignStage): string {
  return `site-design:${stage}:${encodeURIComponent(scope)}`;
}

function designFrom(value: unknown): SiteDesign {
  if (!value || typeof value !== "object" || Object.keys(value as object).length === 0)
    return emptySiteDesign();
  return cleanSiteDesign(value);
}

async function read(scope: string, stage: DesignStage): Promise<SiteDesign> {
  if (!hasSupabaseConfig()) return emptySiteDesign();
  const supabase = await db();
  const { data, error } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", keyFor(scope, stage))
    .maybeSingle();
  if (error) throw error;
  return designFrom(data?.value);
}

export async function readDesignForEditor(scopeInput: unknown) {
  await requirePermission("cms.read");
  const scope = normalizeDesignScope(scopeInput);
  const [draft, published, siteDraft, sitePublished] = await Promise.all([
    read(scope, "draft"),
    read(scope, "published"),
    scope === SITE_DESIGN_SCOPE ? Promise.resolve(null) : read(SITE_DESIGN_SCOPE, "draft"),
    scope === SITE_DESIGN_SCOPE ? Promise.resolve(null) : read(SITE_DESIGN_SCOPE, "published"),
  ]);
  return {
    scope,
    draft,
    published,
    siteDraft,
    sitePublished,
  };
}

/** Public pages only ever see the published version. */
export async function getPublicDesign(scopeInput: unknown): Promise<SiteDesign> {
  if (!hasSupabaseConfig()) return emptySiteDesign();
  const scope = normalizeDesignScope(scopeInput);
  try {
    return await read(scope, "published");
  } catch (error) {
    console.error("Site design fetch failed", scope, error);
    return emptySiteDesign();
  }
}

export async function saveDesignDraft(
  scopeInput: unknown,
  input: unknown,
): Promise<{ scope: string; design: SiteDesign }> {
  const session = await requirePermission("cms.write");
  const scope = normalizeDesignScope(scopeInput);
  const design = cleanSiteDesign(input);
  const supabase = await db();
  const { error } = await supabase.from("site_content").upsert(
    {
      key: keyFor(scope, "draft"),
      value: design,
      updated_by: session.userId,
    },
    { onConflict: "key" },
  );
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "site-design.save-draft",
    entity_type: "site_content",
    entity_id: keyFor(scope, "draft"),
    meta: {
      sections: Object.keys(design.sections).length,
      customSections: design.customSections.length,
    },
  });
  return { scope, design };
}

export async function publishDesign(scopeInput: unknown) {
  const session = await requirePermission("cms.publish");
  const scope = normalizeDesignScope(scopeInput);
  const draft = await read(scope, "draft");
  const supabase = await db();
  const { error } = await supabase.from("site_content").upsert(
    {
      key: keyFor(scope, "published"),
      value: draft,
      updated_by: session.userId,
    },
    { onConflict: "key" },
  );
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "site-design.publish",
    entity_type: "site_content",
    entity_id: keyFor(scope, "published"),
    meta: {
      sections: Object.keys(draft.sections).length,
      customSections: draft.customSections.length,
    },
  });
  if (scope === SITE_DESIGN_SCOPE) revalidatePath("/", "layout");
  else revalidatePath(scope);
  return { scope, design: draft };
}

/** Discards unsaved draft changes by returning the draft to the published design. */
export async function resetDesignDraft(scopeInput: unknown) {
  await requirePermission("cms.write");
  const scope = normalizeDesignScope(scopeInput);
  const published = await read(scope, "published");
  return saveDesignDraft(scope, published);
}
