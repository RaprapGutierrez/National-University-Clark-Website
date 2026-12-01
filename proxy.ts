import { NextRequest, NextResponse } from "next/server";
import {
  copySessionCookies,
  updateSession,
  withNoIndex,
} from "@/lib/supabase/proxy";
import { hasSupabaseConfig } from "@/lib/supabase/env";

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

function notFoundResponse(request: NextRequest, sessionResponse: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = "/not-found-admin";
  // Rewrite to a handler that calls notFound() — same 404 as a missing page.
  return withNoIndex(
    copySessionCookies(sessionResponse, NextResponse.rewrite(url)),
  );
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
  const isMeApi = pathname === "/api/admin/me";
  const isAuthCallback = pathname.startsWith("/auth/");

  if (adminUi || adminApi) {
    withNoIndex(sessionResponse);
  }

  // Hide CMS entirely until Supabase is configured (except internal setup).
  if (!hasSupabaseConfig()) {
    if ((adminUi && !isSetup) || (adminApi && !isBootstrapApi)) {
      return notFoundResponse(request, sessionResponse);
    }
    return sessionResponse;
  }

  if (isAuthCallback) {
    return sessionResponse;
  }

  // One-time bootstrap API (gated by SETUP_SECRET inside the route).
  if (isBootstrapApi) {
    return withNoIndex(sessionResponse);
  }

  // Staff login is the only public-ish entry — still noindex.
  if (isLogin) {
    if (isStaff) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return withNoIndex(
        copySessionCookies(sessionResponse, NextResponse.redirect(url)),
      );
    }
    return withNoIndex(sessionResponse);
  }

  if (isSetup) {
    return withNoIndex(sessionResponse);
  }

  // Admin UI: staff only. Everyone else gets a plain 404 — no login tease.
  if (adminUi) {
    if (!userId || !isStaff) {
      return notFoundResponse(request, sessionResponse);
    }
    return withNoIndex(sessionResponse);
  }

  // /api/admin/me — allow authenticated probe; route returns 404 if not staff.
  if (isMeApi) {
    if (!userId) {
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          NextResponse.json({ error: "Not found" }, { status: 404 }),
        ),
      );
    }
    return withNoIndex(sessionResponse);
  }

  // Admin/CMS/media APIs: staff only.
  if (adminApi) {
    if (!userId || !isStaff) {
      return withNoIndex(
        copySessionCookies(
          sessionResponse,
          NextResponse.json({ error: "Not found" }, { status: 404 }),
        ),
      );
    }
    return withNoIndex(sessionResponse);
  }

  return sessionResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
