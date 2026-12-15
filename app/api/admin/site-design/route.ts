import {
  publishDesign,
  readDesignForEditor,
  resetDesignDraft,
  saveDesignDraft,
} from "@/lib/cms/site-design-store";
import { withAdminApi } from "@/lib/security/api";

function scope(request: Request) {
  return new URL(request.url).searchParams.get("scope") ?? "/";
}

/** Draft and published design for one page (or scope=* for every page). */
export const GET = withAdminApi(async (request) => {
  return Response.json(await readDesignForEditor(scope(request)));
});

/** Save a design draft. This does not change the published website. */
export const PUT = withAdminApi(async (request) => {
  const body = await request.json().catch(() => ({}));
  const result = await saveDesignDraft(body?.scope, body?.design);
  return Response.json({ ok: true, ...result });
});

/** Explicitly publish the current draft. */
export const POST = withAdminApi(async (request) => {
  const body = await request.json().catch(() => ({}));
  const result = await publishDesign(body?.scope);
  return Response.json({ ok: true, ...result });
});

export const DELETE = withAdminApi(async (request) => {
  const result = await resetDesignDraft(scope(request));
  return Response.json({ ok: true, ...result });
});
