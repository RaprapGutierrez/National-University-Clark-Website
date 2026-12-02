import { requireStaffSession } from "@/lib/auth/rbac";
import { withAdminApi } from "@/lib/security/api";
import { hasSupabaseConfig } from "@/lib/supabase/env";

/** Production readiness signals for the staff desk (no secrets returned). */
export const GET = withAdminApi(async () => {
  const session = await requireStaffSession();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
  const vercelUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "";

  return Response.json({
    ok: true,
    checks: {
      supabaseConfigured: hasSupabaseConfig(),
      siteUrlSet: Boolean(siteUrl),
      siteUrlLooksLocal:
        /localhost|127\.0\.0\.1/i.test(siteUrl) || siteUrl.length === 0,
      setupSecretPresent: Boolean(process.env.SETUP_SECRET?.trim()),
      serviceRolePresent: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      vercelDetected: Boolean(process.env.VERCEL),
    },
    hints: {
      publicOrigin: siteUrl || vercelUrl || null,
    },
    viewer: {
      email: session.email,
      isDeveloper: session.isDeveloper,
    },
  });
});
