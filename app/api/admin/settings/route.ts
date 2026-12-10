import {
  readSiteSettingsForAdmin,
  saveSiteSettings,
} from "@/lib/cms/site-settings";
import { withAdminApi } from "@/lib/security/api";

export const GET = withAdminApi(async () => {
  const settings = await readSiteSettingsForAdmin();
  return Response.json({ settings });
});

export const PUT = withAdminApi(async (request) => {
  const body = await request.json();
  const settings = await saveSiteSettings(body?.settings ?? body ?? {});
  return Response.json({ settings });
});
