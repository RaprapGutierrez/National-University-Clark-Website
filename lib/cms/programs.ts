import { revalidatePath } from "next/cache";
import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { isSafeImage } from "@/lib/cms/site-schema";
import {
  programsBySchool,
  type Program,
  type ProgramOutcome,
} from "@/lib/programs";
import { sections } from "@/lib/site";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// site_programs is not in database.types.ts yet, so the client is loosely
// typed. After you regenerate the types you can remove the cast.
async function db() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (await createClient()) as any;
}

type Row = {
  school: string;
  slug: string;
  position: number;
  hidden: boolean;
  data: unknown;
};

// ---------------------------------------------------------------------------
// Cleaning
// ---------------------------------------------------------------------------

function str(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function strList(value: unknown, maxItems: number, maxLen: number) {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => str(v, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function outcomeList(value: unknown): ProgramOutcome[] {
  if (!Array.isArray(value)) return [];
  const out: ProgramOutcome[] = [];
  for (const v of value.slice(0, 40)) {
    if (typeof v === "string") {
      const text = str(v, 600);
      if (text) out.push(text);
    } else if (v && typeof v === "object") {
      const rec = v as Record<string, unknown>;
      const text = str(rec.text, 600);
      const label = str(rec.label, 80);
      if (!text) continue;
      out.push(label ? { label, text } : text);
    }
  }
  return out;
}

/** Only the fields staff can edit. Keys that are present are kept, even when empty. */
export function cleanProgramData(input: unknown): Partial<Program> {
  const raw =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const out: Partial<Program> = {};

  if ("title" in raw) {
    const title = str(raw.title, 120);
    if (title) out.title = title;
  }
  if ("text" in raw) out.text = str(raw.text, 200) || undefined;
  if ("image" in raw) {
    const image = str(raw.image, 300);
    out.image = isSafeImage(image) ? image : undefined;
  }
  if ("about" in raw) out.about = strList(raw.about, 12, 2000);
  if ("careers" in raw) out.careers = strList(raw.careers, 40, 120);
  if ("mission" in raw) out.mission = str(raw.mission, 2000) || undefined;
  if ("vision" in raw) out.vision = str(raw.vision, 2000) || undefined;
  if ("objectives" in raw) out.objectives = strList(raw.objectives, 20, 800);
  if ("outcomes" in raw) out.outcomes = outcomeList(raw.outcomes);
  if ("accreditation" in raw)
    out.accreditation = strList(raw.accreditation, 12, 300);
  return out;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const SCHOOLS =
  sections
    .find((s) => s.slug === "academics")
    ?.pages.filter((p) => p.slug !== "office-of-the-academic-director")
    .map((p) => ({ slug: p.slug, title: p.title })) ?? [];

function assertSchool(school: string) {
  if (!SCHOOLS.some((s) => s.slug === school)) {
    throw new AuthError("School not found", 404);
  }
  return school;
}

// ---------------------------------------------------------------------------
// Merge: code first, then the CMS on top
// ---------------------------------------------------------------------------

function mergeRows(rows: Row[]) {
  const result: Record<string, Program[]> = {};
  for (const [school, list] of Object.entries(programsBySchool)) {
    result[school] = [...list];
  }

  const sorted = [...rows].sort(
    (a, b) => a.position - b.position || a.slug.localeCompare(b.slug),
  );

  for (const row of sorted) {
    const list = result[row.school] ?? (result[row.school] = []);
    const index = list.findIndex((p) => p.slug === row.slug);

    if (row.hidden) {
      if (index >= 0) list.splice(index, 1);
      continue;
    }

    const patch = cleanProgramData(row.data);
    if (index >= 0) {
      list[index] = { ...list[index], ...patch };
    } else {
      list.push({
        slug: row.slug,
        title: patch.title ?? row.slug,
        about: [],
        objectives: [],
        outcomes: [],
        accreditation: [],
        ...patch,
      });
    }
  }
  return result;
}

/** For public pages: the code's programs plus whatever staff changed. */
export async function getProgramsBySchool(): Promise<
  Record<string, Program[]>
> {
  if (!hasSupabaseConfig()) return programsBySchool;
  try {
    const supabase = await db();
    const { data, error } = await supabase
      .from("site_programs")
      .select("school, slug, position, hidden, data");
    if (error) {
      console.error("Programs fetch failed", error.message);
      return programsBySchool;
    }
    return mergeRows((data ?? []) as Row[]);
  } catch (error) {
    console.error("Programs fetch error", error);
    return programsBySchool;
  }
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export type AdminProgram = Program & {
  /** true when the program only exists in the CMS */
  cmsOnly: boolean;
  /** true when staff changed something on a program from the code */
  customized: boolean;
  hidden: boolean;
};

export async function listProgramsForAdmin() {
  await requirePermission("cms.read");
  const supabase = await db();
  const { data, error } = await supabase
    .from("site_programs")
    .select("school, slug, position, hidden, data");
  if (error) throw error;
  const rows = (data ?? []) as Row[];

  const merged = mergeRows(rows);
  const programs: Record<string, AdminProgram[]> = {};

  for (const school of SCHOOLS) {
    const staticSlugs = new Set(
      (programsBySchool[school.slug] ?? []).map((p) => p.slug),
    );
    const schoolRows = rows.filter((r) => r.school === school.slug);
    const visible: AdminProgram[] = (merged[school.slug] ?? []).map((p) => ({
      ...p,
      cmsOnly: !staticSlugs.has(p.slug),
      customized: schoolRows.some((r) => {
        if (r.slug !== p.slug || r.hidden) return false;
        const d = r.data;
        return d && typeof d === "object" && !Array.isArray(d) && Object.keys(d as object).length > 0;
      }),
      hidden: false,
    }));
    // programs from the code that staff hid
    const hidden: AdminProgram[] = (programsBySchool[school.slug] ?? [])
      .filter((p) => schoolRows.some((r) => r.slug === p.slug && r.hidden))
      .map((p) => ({ ...p, cmsOnly: false, customized: true, hidden: true }));
    programs[school.slug] = [...visible, ...hidden];
  }

  return { schools: SCHOOLS, programs };
}

function revalidateProgram(school: string, slug?: string) {
  revalidatePath("/academics");
  revalidatePath(`/academics/${school}`);
  if (slug) revalidatePath(`/academics/${school}/${slug}`);
  revalidatePath("/");
}

export async function saveProgram(
  school: string,
  slug: string,
  input: unknown,
  isNew = false,
) {
  const session = await requirePermission("cms.write");
  assertSchool(school);
  const safeSlug = slugify(slug);
  if (!safeSlug) throw new AuthError("A name is required", 400);

  const data = cleanProgramData(input);
  const isStatic = (programsBySchool[school] ?? []).some(
    (p) => p.slug === safeSlug,
  );
  if (!isStatic && !data.title) throw new AuthError("A name is required", 400);

  const supabase = await db();

  if (isNew) {
    const taken = isStatic
      ? true
      : Boolean(
          (
            await supabase
              .from("site_programs")
              .select("slug")
              .eq("school", school)
              .eq("slug", safeSlug)
              .maybeSingle()
          ).data,
        );
    if (taken) {
      throw new AuthError(
        "A program with this name already exists in this school",
        400,
      );
    }
  }

  const { error } = await supabase.from("site_programs").upsert(
    {
      school,
      slug: safeSlug,
      hidden: false,
      data,
      updated_by: session.userId,
    },
    { onConflict: "school,slug" },
  );
  if (error) throw error;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "program.update",
    entity_type: "site_programs",
    entity_id: `${school}/${safeSlug}`,
    meta: { fields: Object.keys(data) },
  });

  revalidateProgram(school, safeSlug);
  return safeSlug;
}

/**
 * reset  = go back to the original from the code
 * hide   = keep it in the code but do not show it on the website
 * remove = delete a program that only exists in the CMS
 */
export async function changeProgramState(
  school: string,
  slug: string,
  mode: "reset" | "hide" | "remove",
) {
  const session = await requirePermission("cms.write");
  assertSchool(school);
  const supabase = await db();
  const isStatic = (programsBySchool[school] ?? []).some(
    (p) => p.slug === slug,
  );

  if (mode === "hide") {
    if (!isStatic)
      throw new AuthError("Only programs from the code can be hidden", 400);
    const { error } = await supabase
      .from("site_programs")
      .upsert(
        { school, slug, hidden: true, data: {}, updated_by: session.userId },
        { onConflict: "school,slug" },
      );
    if (error) throw error;
  } else {
    if (mode === "remove" && isStatic) {
      throw new AuthError(
        "Programs from the code cannot be deleted. Hide them instead.",
        400,
      );
    }
    const { error } = await supabase
      .from("site_programs")
      .delete()
      .eq("school", school)
      .eq("slug", slug);
    if (error) throw error;
  }

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: `program.${mode}`,
    entity_type: "site_programs",
    entity_id: `${school}/${slug}`,
    meta: {},
  });

  revalidateProgram(school, slug);
}

/**
 * Persist the visible order of programs for a school.
 * `orderedSlugs` must contain the currently visible program slugs (no hidden ones)
 * exactly once. Position is stored on site_programs rows (upserted when missing).
 */
export async function reorderPrograms(school: string, orderedSlugs: unknown) {
  const session = await requirePermission("cms.write");
  assertSchool(school);
  if (!Array.isArray(orderedSlugs)) {
    throw new AuthError("Invalid order", 400);
  }
  const slugs = orderedSlugs.map((s) => slugify(String(s))).filter(Boolean);
  if (slugs.length !== orderedSlugs.length || new Set(slugs).size !== slugs.length) {
    throw new AuthError("Invalid order", 400);
  }

  const supabase = await db();
  const { data, error } = await supabase
    .from("site_programs")
    .select("school, slug, position, hidden, data")
    .eq("school", school);
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  // Allowed slugs = visible merged programs for this school (code + cms, minus hidden).
  const merged = mergeRows(rows);
  const visible = (merged[school] ?? []).map((p) => p.slug);
  if (slugs.length !== visible.length || !slugs.every((s) => visible.includes(s))) {
    throw new AuthError("Order does not match the current programs", 400);
  }

  const payload = slugs.map((slug, index) => {
    const row = bySlug.get(slug);
    return {
      school,
      slug,
      position: (index + 1) * 10,
      hidden: row?.hidden ?? false,
      data: row?.data ?? {},
      updated_by: session.userId,
    };
  });

  const { error: upsertError } = await supabase
    .from("site_programs")
    .upsert(payload, { onConflict: "school,slug" });
  if (upsertError) throw upsertError;

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "program.reorder",
    entity_type: "site_programs",
    entity_id: school,
    meta: { count: slugs.length },
  });

  revalidateProgram(school);
}
