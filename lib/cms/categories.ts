import { AuthError, requirePermission } from "@/lib/auth/rbac";
import { assertUuid } from "@/lib/security/filters";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { CmsCategory } from "@/lib/supabase/database.types";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function listCategories() {
  await requirePermission("cms.read");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_categories")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as CmsCategory[];
}

/** Public read for story forms / visitors — no staff permission required. */
export async function listCategoriesPublic() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_categories")
    .select("id, name, slug, description")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Pick<
    CmsCategory,
    "id" | "name" | "slug" | "description"
  >[];
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  description?: string | null;
}) {
  await requirePermission("cms.write");
  const name = sanitizePlainText(input.name, 80);
  if (!name) throw new AuthError("Name is required", 400);
  const slug = slugify(input.slug || name);
  if (!slug) throw new AuthError("Slug is required", 400);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_categories")
    .insert({
      name,
      slug,
      description: input.description
        ? sanitizePlainText(String(input.description), 240)
        : null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as CmsCategory;
}

export async function updateCategory(
  id: string,
  input: {
    name?: string;
    slug?: string;
    description?: string | null;
  },
) {
  await requirePermission("cms.write");
  const safeId = assertUuid(id);
  const patch: {
    name?: string;
    slug?: string;
    description?: string | null;
  } = {};
  if (input.name !== undefined) {
    const name = sanitizePlainText(input.name, 80);
    if (!name) throw new AuthError("Name is required", 400);
    patch.name = name;
  }
  if (input.slug !== undefined) {
    const slug = slugify(input.slug);
    if (!slug) throw new AuthError("Slug is required", 400);
    patch.slug = slug;
  }
  if (input.description !== undefined) {
    patch.description =
      input.description == null || input.description === ""
        ? null
        : sanitizePlainText(String(input.description), 240);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cms_categories")
    .update(patch)
    .eq("id", safeId)
    .select("*")
    .single();
  if (error) throw error;
  return data as CmsCategory;
}

export async function deleteCategory(id: string) {
  await requirePermission("cms.delete");
  const safeId = assertUuid(id);
  const supabase = await createClient();
  const { error } = await supabase
    .from("cms_categories")
    .delete()
    .eq("id", safeId);
  if (error) throw error;
}
