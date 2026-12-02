import { AuthError } from "@/lib/auth/rbac";
import { assertCsrf } from "@/lib/security/csrf";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function allowedOrigins(): string[] {
  const origins = new Set<string>();

  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (site) origins.add(site);

  const vercel = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`
    : null;
  if (vercel) origins.add(vercel);

  // Local / preview convenience
  origins.add("http://localhost:3000");
  origins.add("http://127.0.0.1:3000");

  return [...origins];
}

function originFromUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/**
 * CSRF-style same-origin check for cookie-authenticated mutating admin APIs.
 * Supabase sessions are HttpOnly cookies — browsers send them cross-site unless
 * we reject foreign Origins.
 */
export function assertSameOrigin(request: Request) {
  if (!MUTATING.has(request.method.toUpperCase())) return;

  const allowed = allowedOrigins();
  const requestOrigin = originFromUrl(request.url);
  if (requestOrigin) allowed.push(requestOrigin);

  const origin =
    originFromUrl(request.headers.get("origin")) ??
    originFromUrl(request.headers.get("referer"));

  // Some same-site navigations omit Origin; require at least one signal in prod.
  if (!origin) {
    if (process.env.NODE_ENV === "production") {
      throw new AuthError("Forbidden", 403);
    }
    return;
  }

  if (!allowed.includes(origin)) {
    throw new AuthError("Forbidden", 403);
  }
}

/** Reject oversized JSON bodies before parsing (basic DoS brake). */
export function assertContentLength(request: Request, maxBytes: number) {
  const raw = request.headers.get("content-length");
  if (!raw) return;
  const n = Number(raw);
  if (Number.isFinite(n) && n > maxBytes) {
    throw new AuthError("Payload too large", 413);
  }
}

/**
 * Soft signal only — never treat tooling as proof of attack.
 * Blocks empty/abusive automated hammering patterns on sensitive routes.
 */
export function assertNotObviousBotFlood(request: Request) {
  const ua = request.headers.get("user-agent")?.trim() ?? "";
  if (!ua || ua.length < 8) {
    throw new AuthError("Forbidden", 403);
  }
}

export function enforceAdminApiGuard(
  request: Request,
  options?: { heavy?: boolean },
) {
  assertNotObviousBotFlood(request);
  assertSameOrigin(request);
  assertCsrf(request);
  assertContentLength(request, options?.heavy ? 55 * 1024 * 1024 : 512 * 1024);

  const ip = clientIp(request);
  const windowMs = 60_000;
  const limit = options?.heavy ? 20 : 90;
  const result = rateLimit({
    key: `admin-api:${ip}`,
    limit,
    windowMs,
  });
  if (!result.ok) {
    throw new AuthError(
      `Too many requests. Try again in ${result.retryAfterSec}s.`,
      429,
    );
  }
}

export function enforceLoginPageLimit(request: Request) {
  const ip = clientIp(request);
  const result = rateLimit({
    key: `admin-login:${ip}`,
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (!result.ok) {
    return {
      blocked: true as const,
      retryAfterSec: result.retryAfterSec,
    };
  }
  return { blocked: false as const };
}

export function enforceBootstrapLimit(request: Request) {
  const ip = clientIp(request);
  const result = rateLimit({
    key: `bootstrap:${ip}`,
    limit: 5,
    windowMs: 15 * 60_000,
  });
  if (!result.ok) {
    throw new AuthError("Too many attempts", 429);
  }
}

export function timingSafeEqualString(a: string, b: string) {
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

/** Bootstrap + login gate: origin + CSRF (no full admin API rate tier). */
export function enforcePublicAdminMutation(request: Request) {
  assertNotObviousBotFlood(request);
  assertSameOrigin(request);
  assertCsrf(request);
}
