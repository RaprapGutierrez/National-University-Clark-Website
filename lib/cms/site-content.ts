import { revalidatePath } from "next/cache";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import {
  cleanValues,
  getSection,
  withDefaults,
  type HomeApply,
  type HomeCta,
  type HomeHero,
  type HomeSchools,
} from "@/lib/cms/site-schema";
import type {
  AboutAccreditationText,
  AboutLeadershipText,
  AboutOverviewText,
  AboutRecognitionsText,
  AboutStoryText,
  AboutTourText,
  AboutValuesText,
  AboutVmgoText,
} from "@/lib/cms/site-sections/about";
import type {
  AdmissionsGeneral,
  AdmissionsPortals,
  AdmissionsRequirements,
  AdmissionsSteps,
  ScholarshipApply,
  ScholarshipDiscounts,
  ScholarshipIntro,
  ScholarshipPrograms,
  ScholarshipUaeb,
} from "@/lib/cms/site-sections/admissions";
import type { AcademicOffice } from "@/lib/cms/site-sections/academic-office";
import type {
  AlumniDirectory,
  AlumniIntro,
} from "@/lib/cms/site-sections/alumni";
import type {
  ResearchOffice,
  ResearchResearchers,
} from "@/lib/cms/site-sections/research";
import type {
  StudentEvents,
  StudentLifeCta,
  StudentLifeIntro,
  StudentLifeMoments,
  StudentLifePathways,
  StudentOrganizations,
  StudentServices,
} from "@/lib/cms/site-sections/student-life";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// The site_content table is not in database.types.ts yet, so this client is
// loosely typed. After you regenerate the types you can remove the cast.
async function db() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (await createClient()) as any;
}

type ContentMap = {
  "home-hero": HomeHero;
  "home-schools": HomeSchools;
  "home-apply": HomeApply;
  "home-cta": HomeCta;
  "admissions-general": AdmissionsGeneral;
  "admissions-steps": AdmissionsSteps;
  "admissions-requirements": AdmissionsRequirements;
  "admissions-portals": AdmissionsPortals;
  "scholarship-intro": ScholarshipIntro;
  "scholarship-programs": ScholarshipPrograms;
  "scholarship-apply": ScholarshipApply;
  "scholarship-uaeb": ScholarshipUaeb;
  "scholarship-discounts": ScholarshipDiscounts;
  "student-life-intro": StudentLifeIntro;
  "student-life-pathways": StudentLifePathways;
  "student-life-moments": StudentLifeMoments;
  "student-life-cta": StudentLifeCta;
  "student-events": StudentEvents;
  "student-organizations": StudentOrganizations;
  "student-services": StudentServices;
  "about-overview": AboutOverviewText;
  "about-story": AboutStoryText;
  "about-leadership": AboutLeadershipText;
  "about-vmgo": AboutVmgoText;
  "about-values": AboutValuesText;
  "about-accreditation": AboutAccreditationText;
  "about-recognitions": AboutRecognitionsText;
  "about-tour": AboutTourText;
  "research-office": ResearchOffice;
  "research-researchers": ResearchResearchers;
  "alumni-intro": AlumniIntro;
  "alumni-directory": AlumniDirectory;
  "academic-office": AcademicOffice;
};

/** For public pages: saved text if there is any, otherwise the backup text. */
export async function getSiteContent<K extends keyof ContentMap>(
  id: K,
): Promise<ContentMap[K]> {
  const section = getSection(id)!;
  if (!hasSupabaseConfig()) return section.defaults as ContentMap[K];

  try {
    const supabase = await db();
    const { data, error } = await supabase
      .from("site_content")
      .select("value")
      .eq("key", id)
      .maybeSingle();
    if (error) {
      console.error("Site content fetch failed", id, error.message);
      return section.defaults as ContentMap[K];
    }
    return withDefaults(section, data?.value) as ContentMap[K];
  } catch (error) {
    console.error("Site content fetch error", id, error);
    return section.defaults as ContentMap[K];
  }
}

/** For the admin editor: the values to show, and whether any were saved. */
export async function readSiteContentForEditor(id: string) {
  await requirePermission("cms.read");
  const section = getSection(id);
  if (!section) throw new AuthError("Section not found", 404);

  const supabase = await db();
  const { data, error } = await supabase
    .from("site_content")
    .select("value, updated_at")
    .eq("key", id)
    .maybeSingle();
  if (error) throw error;

  return {
    id,
    values: withDefaults(section, data?.value),
    customized: Boolean(data),
    updatedAt: (data?.updated_at as string | undefined) ?? null,
  };
}

export async function saveSiteContent(id: string, input: unknown) {
  const session = await requirePermission("cms.write");
  const section = getSection(id);
  if (!section) throw new AuthError("Section not found", 404);

  const value = cleanValues(section, input);
  const supabase = await db();

  const { error } = await supabase
    .from("site_content")
    .upsert(
      { key: id, value, updated_by: session.userId },
      { onConflict: "key" },
    );
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "site.update",
    entity_type: "site_content",
    entity_id: id,
    meta: { fields: Object.keys(value) },
  });

  revalidatePath(section.path);
  return withDefaults(section, value);
}

/** Goes back to the original text written in the code. */
export async function resetSiteContent(id: string) {
  const session = await requirePermission("cms.write");
  const section = getSection(id);
  if (!section) throw new AuthError("Section not found", 404);

  const supabase = await db();
  const { error } = await supabase.from("site_content").delete().eq("key", id);
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "site.reset",
    entity_type: "site_content",
    entity_id: id,
    meta: {},
  });

  revalidatePath(section.path);
  return withDefaults(section, {});
}
