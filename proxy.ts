import { NextRequest, NextResponse } from "next/server";
import {
  copySessionCookies,
  updateSession,
  withNoIndex,
} from "@/lib/supabase/proxy";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import { ensureCsrfCookie } from "@/lib/security/csrf";
import { applySecurityHeaders } from "@/lib/security/headers";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isAdminApi(pathname: string) {
  return (
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/cms") ||
    pathname.startsWith("/api/media")
  );
}

function secure(
  request: NextRequest,
  response: NextResponse,
  options?: { isAdmin?: boolean },
) {
  applySecurityHeaders(response, options);
  if (options?.isAdmin) {
    ensureCsrfCookie(request, response);
  }
  return response;
}

function notFoundResponse(request: NextRequest, sessionResponse: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = "/not-found-admin";
  return withNoIndex(
    copySessionCookies(
      sessionResponse,
      secure(request, NextResponse.rewrite(url), { isAdmin: true }),
    ),
  );
}

function tooMany(request: NextRequest, retryAfterSec: number) {
  const res = NextResponse.json(
    { error: "Too many requests" },
    { status: 429 },
  );
  res.headers.set("Retry-After", String(retryAfterSec));
  return withNoIndex(secure(request, res, { isAdmin: true }));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const taggedRequest = new NextRequest(request.url, {
    headers: requestHeaders,
  });
  request.cookies.getAll().forEach((c) => {
    taggedRequest.cookies.set(c.name, c.value);
  });

  const { response: sessionResponse, userId, isStaff } =
    await updateSession(taggedRequest);

  const adminUi = isAdminPath(pathname);
  const adminApi = isAdminApi(pathname);
  const isLogin = pathname === "/admin/login";
  const isSetup = pathname === "/admin/setup";
  const isBootstrapApi = pathname === "/api/admin/bootstrap";
  const isAuthGate = pathname === "/api/admin/auth/gate";
  const isMeApi = pathname === "/api/admin/me";
  const isAuthCallback = pathname.startsWith("/auth/");

  if (adminUi || adminApi) {
    withNoIndex(sessionResponse);
  }

  // Edge rate limit for login page + bootstrap (credential stuffing brake).
  if (isLogin || isAuthGate || isBootstrapApi) {
    const limited = rateLimit({
      key: `edge-auth:${clientIp(request)}:${pathname}`,
      limit: isBootstrapApi ? 8 : 40,
      windowMs: 10 * 60_000,
    });
    if (!limited.ok) {
      return tooMany(request, limited.retryAfterSec);
    }
  }

  // Hide CMS entirely until Supabase is configured (except internal setup).
  if (!hasSupabaseConfig()) {
    if ((adminUi && !isSetup) || (adminApi && !isBootstrapApi && !isAuthGate)) {
      return notFoundResponse(request, sessionResponse);
    }
    return secure(request, sessionResponse, {
      isAdmin: adminUi || adminApi,
    });
  }

  if (isAuthCallback) {
    return secure(request, sessionResponse);
  }

  // Pre-login throttle endpoint — public, no staff cookie required.
  if (isAuthGate) {
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  // One-time bootstrap API (gated by SETUP_SECRET inside the route).
  if (isBootstrapApi) {
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  // Staff login is the only public-ish entry — still noindex.
  if (isLogin) {
    if (isStaff) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          secure(request, NextResponse.redirect(url), { isAdmin: true }),
        ),
      );
    }
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  if (isSetup) {
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  // Admin UI: staff only. Guests go to sign-in; signed-in non-staff stay opaque.
  if (adminUi) {
    if (!userId) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      if (pathname !== "/admin") {
        url.searchParams.set("next", pathname);
      }
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          secure(request, NextResponse.redirect(url), { isAdmin: true }),
        ),
      );
    }
    if (!isStaff) {
      return notFoundResponse(request, sessionResponse);
    }
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  // /api/admin/me — allow authenticated probe; route returns 404 if not staff.
  if (isMeApi) {
    if (!userId) {
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          secure(
            request,
            NextResponse.json({ error: "Not found" }, { status: 404 }),
            { isAdmin: true },
          ),
        ),
      );
    }
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  // Admin/CMS/media APIs: staff only. Opaque 404 for outsiders.
  if (adminApi) {
    if (!userId || !isStaff) {
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          secure(
            request,
            NextResponse.json({ error: "Not found" }, { status: 404 }),
            { isAdmin: true },
          ),
        ),
      );
    }
    return withNoIndex(
      secure(request, sessionResponse, { isAdmin: true }),
    );
  }

  return secure(request, sessionResponse);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
