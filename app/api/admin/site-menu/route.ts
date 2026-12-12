import { readMenuForEditor, resetMenu, saveMenu } from "@/lib/cms/site-menu";
import { withAdminApi } from "@/lib/security/api";

// The menu bar, for the menu editor
export const GET = withAdminApi(async () => {
  return Response.json(await readMenuForEditor());
});

// Save the menu bar. Send { menu }.
export const PUT = withAdminApi(async (request) => {
  const body = await request.json();
  const menu = await saveMenu(body?.menu);
  return Response.json({ menu, customized: true });
});

// Go back to the menu written in the code
export const DELETE = withAdminApi(async () => {
  const menu = await resetMenu();
  return Response.json({ menu, customized: false });
});
