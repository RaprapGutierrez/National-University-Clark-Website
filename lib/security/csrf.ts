import type { NextRequest, NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/rbac";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
} from "@/lib/security/csrf-constants";

export { CSRF_COOKIE, CSRF_HEADER } from "@/lib/security/csrf-constants";

function timingSafeEqualString(a: string, b: string) {
  const enc = new TextEncoder();
  const aa = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(aa.length, bb.length);
  let mismatch = aa.length === bb.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    mismatch |= (aa[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return mismatch === 0;
}

const TOKEN_RE = /^[a-f0-9]{32,128}$/i;
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function createCsrfToken() {
  const a = crypto.randomUUID().replace(/-/g, "");
  const b = crypto.randomUUID().replace(/-/g, "");
  return `${a}${b}`;
}

function parseCookie(header: string | null, name: string) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return rest.join("=");
      }
    }
  }
  return null;
}

export function readCsrfCookie(request: Request | NextRequest) {
  if ("cookies" in request && typeof request.cookies?.get === "function") {
    return request.cookies.get(CSRF_COOKIE)?.value ?? null;
  }
  return parseCookie(request.headers.get("cookie"), CSRF_COOKIE);
}

/** Issue / refresh the double-submit CSRF cookie (readable by JS). */
export function ensureCsrfCookie(request: NextRequest, response: NextResponse) {
  const existing = readCsrfCookie(request);
  const token =
    existing && TOKEN_RE.test(existing) ? existing : createCsrfToken();

  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return token;
}

/**
 * Double-submit CSRF: cookie value must equal X-CSRF-Token header.
 * Complements Origin/Referer checks for cookie-authenticated mutating APIs.
 */
export function assertCsrf(request: Request) {
  if (!MUTATING.has(request.method.toUpperCase())) return;

  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") {
    throw new AuthError("Forbidden", 403);
  }

  const cookieToken = readCsrfCookie(request);
  const headerToken = request.headers.get(CSRF_HEADER)?.trim() ?? "";

  if (
    !cookieToken ||
    !headerToken ||
    !TOKEN_RE.test(cookieToken) ||
    !TOKEN_RE.test(headerToken) ||
    !timingSafeEqualString(cookieToken, headerToken)
  ) {
    throw new AuthError("CSRF check failed", 403);
  }
}
