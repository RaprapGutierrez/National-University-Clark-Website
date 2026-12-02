import { AuthError, jsonAuthError } from "@/lib/auth/rbac";
import { enforceAdminApiGuard } from "@/lib/security/request-guard";
import { applySecurityHeaders } from "@/lib/security/headers";

type Handler = (
  request: Request,
  context?: unknown,
) => Promise<Response> | Response;

/** Wrap staff API routes with origin + rate-limit guards and safe errors. */
export function withAdminApi(
  handler: Handler,
  options?: { heavy?: boolean },
): Handler {
  return async (request, context) => {
    try {
      enforceAdminApiGuard(request, options);
      const response = await handler(request, context);
      applySecurityHeaders(response, { isAdmin: true });
      response.headers.set("Cache-Control", "no-store");
      return response;
    } catch (error) {
      const response = jsonAuthError(error);
      applySecurityHeaders(response, { isAdmin: true });
      response.headers.set("Cache-Control", "no-store");
      if (error instanceof AuthError && error.status === 429) {
        response.headers.set("Retry-After", "60");
      }
      return response;
    }
  };
}
