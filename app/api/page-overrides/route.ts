import { getPublicOverrides, normalizePath } from "@/lib/cms/page-overrides";

const none = { texts: {}, images: {} };

// Public: the words and photos staff changed on a page. Read by components/PageOverrides.tsx
export async function GET(request: Request) {
  let path: string;
  try {
    path = normalizePath(new URL(request.url).searchParams.get("path"));
  } catch {
    return Response.json(none);
  }
  const data = await getPublicOverrides(path);
  return Response.json(data, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
