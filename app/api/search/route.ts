import { searchPublicContent } from "@/lib/cms/search";
import { applySecurityHeaders } from "@/lib/security/headers";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  const limited = rateLimit({
    key: `search:${clientIp(request)}`,
    limit: 60,
    windowMs: 60_000,
  });
  if (!limited.ok) {
    const res = Response.json(
      { error: "Too many requests" },
      { status: 429 },
    );
    res.headers.set("Retry-After", String(limited.retryAfterSec));
    applySecurityHeaders(res);
    return res;
  }

  const q = new URL(request.url).searchParams.get("q");
  const result = await searchPublicContent(q);
  const res = Response.json(result, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=60",
    },
  });
  applySecurityHeaders(res);
  return res;
}
