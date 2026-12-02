"use client";

import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/security/csrf-constants";

function readCsrfCookie() {
  if (typeof document === "undefined") return "";
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq);
    if (key !== CSRF_COOKIE) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1));
    } catch {
      return part.slice(eq + 1);
    }
  }
  return "";
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Same-origin admin fetch that attaches the double-submit CSRF header.
 * Cookie `nuc_csrf` is issued by the proxy on /admin and staff API routes.
 */
export function adminFetch(input: RequestInfo | URL, init?: RequestInit) {
  const method = (init?.method ?? "GET").toUpperCase();
  const headers = new Headers(init?.headers);

  if (MUTATING.has(method)) {
    const token = readCsrfCookie();
    if (token) headers.set(CSRF_HEADER, token);
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
  });
}
