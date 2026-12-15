import { AuthError } from "@/lib/auth/rbac";
import {
  changeProgramState,
  listProgramsForAdmin,
  reorderPrograms,
  saveProgram,
  slugify,
} from "@/lib/cms/programs";
import { withAdminApi } from "@/lib/security/api";

function param(request: Request, name: string) {
  const value = new URL(request.url).searchParams.get(name) ?? "";
  if (!/^[a-z0-9-]{1,80}$/.test(value)) {
    throw new AuthError(`Invalid ${name}`, 400);
  }
  return value;
}

export const GET = withAdminApi(async () => {
  return Response.json(await listProgramsForAdmin());
});

/** Save a program. For a new one, send isNew: true and the title; the web address is made from it. */
export const PUT = withAdminApi(async (request) => {
  const body = await request.json();
  const school = String(body?.school ?? "");

  // Reorder the visible programs for a school.
  if (body?.action === "reorder") {
    await reorderPrograms(school, body?.order);
    return Response.json({ ok: true });
  }

  let slug = String(body?.slug ?? "");
  if (body?.isNew) {
    slug = slugify(String(body?.data?.title ?? ""));
  }
  const saved = await saveProgram(school, slug, body?.data, Boolean(body?.isNew));
  return Response.json({ slug: saved });
});

export const DELETE = withAdminApi(async (request) => {
  const school = param(request, "school");
  const slug = param(request, "slug");
  const mode = new URL(request.url).searchParams.get("mode");
  if (mode !== "reset" && mode !== "hide" && mode !== "remove") {
    throw new AuthError("Invalid mode", 400);
  }
  await changeProgramState(school, slug, mode);
  return Response.json({ ok: true });
});
