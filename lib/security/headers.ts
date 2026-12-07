import type { NextResponse } from "next/server";

/** Baseline browser defenses for every response. */
export function applySecurityHeaders(
  response: NextResponse | Response,
  options?: { isAdmin?: boolean },
) {
  const headers = response.headers;
  const isProd = process.env.NODE_ENV === "production";

  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", options?.isAdmin ? "DENY" : "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-DNS-Prefetch-Control", "off");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");

  // HSTS only meaningful on HTTPS (Vercel terminates TLS).
  if (isProd) {
    headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }

  // React/Next dev tooling needs eval(); production stays without it.
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  const common = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    options?.isAdmin ? "frame-ancestors 'none'" : "frame-ancestors 'self'",
    "object-src 'none'",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    scriptSrc,
  ];

  if (isProd) {
    common.push("upgrade-insecure-requests");
  }

  if (options?.isAdmin) {
    headers.set(
      "Content-Security-Policy",
      [
        ...common,
        "img-src 'self' data: blob: https://*.supabase.co",
        "media-src 'self' https://*.supabase.co",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      ].join("; "),
    );
  } else {
    headers.set(
      "Content-Security-Policy",
      [
        ...common,
        "img-src 'self' data: blob: https://*.supabase.co https:",
        "media-src 'self' https://*.supabase.co https:",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co https:",
      ].join("; "),
    );
  }

  return response;
}
