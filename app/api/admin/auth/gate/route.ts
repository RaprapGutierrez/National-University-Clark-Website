import { jsonAuthError } from "@/lib/auth/rbac";
import { applySecurityHeaders } from "@/lib/security/headers";
import {
  enforceLoginPageLimit,
  enforcePublicAdminMutation,
} from "@/lib/security/request-guard";

/**
 * Pre-login throttle. Client must pass this before Supabase password sign-in.
 * Limits credential stuffing without exposing whether an email exists.
 */
export async function POST(request: Request) {
  try {
    enforcePublicAdminMutation(request);
    const limited = enforceLoginPageLimit(request);
    if (limited.blocked) {
      const res = Response.json(
        { error: "Too many sign-in attempts. Please wait and try again." },
        { status: 429 },
      );
      res.headers.set("Retry-After", String(limited.retryAfterSec));
      applySecurityHeaders(res, { isAdmin: true });
      return res;
    }
    const res = Response.json({ ok: true });
    applySecurityHeaders(res, { isAdmin: true });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (error) {
    const res = jsonAuthError(error);
    applySecurityHeaders(res, { isAdmin: true });
    return res;
  }
}
