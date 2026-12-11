import {
  SITE_SCOPE,
  getPublicOverrides,
  normalizePath,
} from "@/lib/cms/page-overrides";

// Public: the words and photos staff changed on a page. Read by components/PageOverrides.tsx
export async function GET(request: Request) {
  let path: string;
  try {
    path = normalizePath(new URL(request.url).searchParams.get("path"));
  } catch {
    // Pages that are not edited here (for example programs) still show the
    // header and footer changes
    path = SITE_SCOPE;
  }
  const data = await getPublicOverrides(path);
  return Response.json(data, {
    headers: {
      "Cache-Control":
        "public, max-age=0, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
