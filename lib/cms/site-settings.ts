import { requireAdministrator } from "@/lib/auth/rbac";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import type { Json } from "@/lib/supabase/database.types";

export type SiteSettings = {
  commentsHeld: boolean;
  contactEmail: string;
  contactPhone: string;
  searchHint: string;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  commentsHeld: true,
  contactEmail: "",
  contactPhone: "",
  searchHint: "Search news, events, and research",
};

function asSettings(value: unknown): SiteSettings {
  const raw =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  return {
    commentsHeld:
      typeof raw.commentsHeld === "boolean"
        ? raw.commentsHeld
        : DEFAULT_SITE_SETTINGS.commentsHeld,
    contactEmail:
      typeof raw.contactEmail === "string"
        ? sanitizePlainText(raw.contactEmail, 120)
        : "",
    contactPhone:
      typeof raw.contactPhone === "string"
        ? sanitizePlainText(raw.contactPhone, 40)
        : "",
    searchHint:
      typeof raw.searchHint === "string"
        ? sanitizePlainText(raw.searchHint, 120)
        : DEFAULT_SITE_SETTINGS.searchHint,
  };
}

export async function readSiteSettings(): Promise<SiteSettings> {
  if (!hasSupabaseConfig()) return { ...DEFAULT_SITE_SETTINGS };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", "site-settings")
    .maybeSingle();
  if (error) throw error;
  return asSettings(data?.value);
}

export async function readSiteSettingsForAdmin() {
  await requireAdministrator();
  return readSiteSettings();
}

export async function saveSiteSettings(input: Partial<SiteSettings>) {
  const session = await requireAdministrator();
  const current = await readSiteSettings();
  const next: SiteSettings = {
    commentsHeld:
      typeof input.commentsHeld === "boolean"
        ? input.commentsHeld
        : current.commentsHeld,
    contactEmail:
      input.contactEmail !== undefined
        ? sanitizePlainText(String(input.contactEmail), 120)
        : current.contactEmail,
    contactPhone:
      input.contactPhone !== undefined
        ? sanitizePlainText(String(input.contactPhone), 40)
        : current.contactPhone,
    searchHint:
      input.searchHint !== undefined
        ? sanitizePlainText(String(input.searchHint), 120) ||
          DEFAULT_SITE_SETTINGS.searchHint
        : current.searchHint,
  };

  const supabase = await createClient();
  const { error } = await supabase.from("site_content").upsert({
    key: "site-settings",
    value: next as unknown as Json,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "settings.update",
    entity_type: "site_content",
    entity_id: "site-settings",
    meta: next as unknown as Json,
  });

  return next;
}
