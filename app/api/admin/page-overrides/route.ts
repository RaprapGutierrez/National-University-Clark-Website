import { normalizePath, readOverridesForEditor, resetOverrides, saveOverrides } from "@/lib/cms/page-overrides";
import { withAdminApi } from "@/lib/security/api";

function pathOf(request: Request) {
  return normalizePath(new URL(request.url).searchParams.get("path"));
}

// The changes of one page (and of the header and footer), for the website editor
export const GET = withAdminApi(async (request) => {
  return Response.json(await readOverridesForEditor(pathOf(request)));
});

// Save the changes of one page. Send { path, texts, images }.
export const PUT = withAdminApi(async (request) => {
  const body = await request.json();
  const path = normalizePath(body?.path);
  const saved = await saveOverrides(path, body);
  return Response.json({ path, ...saved });
});

// Go back to the original text and photos of one page
export const DELETE = withAdminApi(async (request) => {
  const path = pathOf(request);
  const saved = await resetOverrides(path);
  return Response.json({ path, ...saved });
});
