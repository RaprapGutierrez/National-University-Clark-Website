import { AuthError } from "@/lib/auth/rbac";
import {
  readSiteContentForEditor,
  resetSiteContent,
  saveSiteContent,
} from "@/lib/cms/site-content";
import { readAllSiteContentForEditor } from "@/lib/cms/site-content-admin";
import { withAdminApi } from "@/lib/security/api";

function sectionId(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[a-z0-9-]{1,60}$/.test(id)) {
    throw new AuthError("Invalid section", 400);
  }
  return id;
}

export const GET = withAdminApi(async (request) => {
  // ?all=1 gives every section at once (used by the website editor)
  if (new URL(request.url).searchParams.get("all")) {
    return Response.json(await readAllSiteContentForEditor());
  }
  const result = await readSiteContentForEditor(sectionId(request));
  return Response.json(result);
});

export const PUT = withAdminApi(async (request) => {
  const id = sectionId(request);
  const body = await request.json();
  const values = await saveSiteContent(id, body?.values);
  return Response.json({ id, values, customized: true });
});

export const DELETE = withAdminApi(async (request) => {
  const id = sectionId(request);
  const values = await resetSiteContent(id);
  return Response.json({ id, values, customized: false });
});
