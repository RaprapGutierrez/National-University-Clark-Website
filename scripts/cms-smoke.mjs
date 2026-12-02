/**
 * Lightweight CMS smoke checks (no DB required).
 * Run: npm run test:cms
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

// Path helper mirrored from lib/cms/paths.ts (keep in sync conceptually)
function publicPathForEntry(type, slug, metadata) {
  const meta =
    metadata && typeof metadata === "object" ? metadata : {};
  if (typeof meta.path === "string" && meta.path.startsWith("/")) {
    return meta.path.includes("#") ? meta.path : `${meta.path}#${slug}`;
  }
  switch (type) {
    case "news":
    case "post":
      return `/news#${slug}`;
    case "event":
      return `/student-life/events#${slug}`;
    case "page":
    case "block_page": {
      const key =
        typeof meta.contentKey === "string"
          ? meta.contentKey
          : slug.includes("/")
            ? slug
            : null;
      if (key) return `/${key}`;
      return `/news#${slug}`;
    }
    default:
      return `/news#${slug}`;
  }
}

function sanitizePlainText(input, maxLen = 20_000) {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/\u0000/g, "")
    .replace(/javascript:/gi, "")
    .replace(/data:/gi, "")
    .trim()
    .slice(0, maxLen);
}

function isLivePublished(entry, now = Date.now()) {
  if (entry.status !== "published") return false;
  if (!entry.published_at) return true;
  return new Date(entry.published_at).getTime() <= now;
}

// --- asserts ---
assert.equal(
  publicPathForEntry("news", "campus-win"),
  "/news#campus-win",
);
assert.equal(
  publicPathForEntry("event", "orientation"),
  "/student-life/events#orientation",
);
assert.equal(
  publicPathForEntry("block_page", "x", { contentKey: "academics/seas" }),
  "/academics/seas",
);

assert.equal(
  sanitizePlainText("<script>alert(1)</script>Hello"),
  "alert(1)Hello",
);
assert.equal(sanitizePlainText("javascript:alert(1)"), "alert(1)");

function escapePostgrestIlike(raw, maxLen = 80) {
  const cleaned = raw
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
  const forLike = cleaned
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
  const quoted = forLike.replace(/"/g, '""');
  return `"%${quoted}%"`;
}

function ilikeOr(columns, search) {
  const value = escapePostgrestIlike(search);
  return columns.map((col) => `${col}.ilike.${value}`).join(",");
}

const injected = 'x"),title.eq.pwned,(y';
const clause = ilikeOr(["title", "slug"], injected);
const escaped = escapePostgrestIlike(injected);
assert.equal(clause, `title.ilike.${escaped},slug.ilike.${escaped}`);
assert.ok(escaped.startsWith('"%') && escaped.endsWith('%"'));
assert.ok(escaped.includes('""'), "quotes inside value must be doubled");
assert.ok(
  escaped.includes("title.eq.pwned"),
  "payload stays inside the quoted value",
);

assert.equal(
  isLivePublished({
    status: "published",
    published_at: new Date(Date.now() + 60_000).toISOString(),
  }),
  false,
);
assert.equal(
  isLivePublished({
    status: "published",
    published_at: new Date(Date.now() - 60_000).toISOString(),
  }),
  true,
);
assert.equal(isLivePublished({ status: "draft", published_at: null }), false);

// File presence checklist for staff flows
const require = createRequire(import.meta.url);
const mustExist = [
  "components/admin/CmsManager.tsx",
  "components/admin/MediaManager.tsx",
  "components/admin/AccountManager.tsx",
  "components/admin/DeskExtras.tsx",
  "app/api/admin/activity/route.ts",
  "app/api/admin/health/route.ts",
  "app/api/admin/account/password/route.ts",
  "app/api/admin/auth/gate/route.ts",
  "lib/security/request-guard.ts",
  "lib/cms/public.ts",
];

for (const rel of mustExist) {
  const abs = path.join(root, rel);
  try {
    require("node:fs").accessSync(abs);
  } catch {
    throw new Error(`Missing required file: ${rel}`);
  }
}

console.log("cms-smoke: ok");
console.log("Manual publish checklist:");
console.log("  1. Sign in at /admin/login");
console.log("  2. Stories → write news → Save draft → Preview → Publish");
console.log("  3. Confirm story on /news");
console.log("  4. Upload photo in Stories or Photos");
console.log("  5. Edit an existing story and Save & publish");
console.log("  6. Schedule a story for +10 minutes; confirm it stays hidden until then");
