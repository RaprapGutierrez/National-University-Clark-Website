/** Strip tags / dangerous protocol schemes from staff-authored plain text. */
export function sanitizePlainText(input: string, maxLen = 20_000): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/vbscript:/gi, "")
    .replace(/data:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .trim()
    .slice(0, maxLen);
}

function safeHttpUrl(value: unknown, maxLen = 2000): string {
  if (typeof value !== "string") return "";
  const v = value.trim().slice(0, maxLen);
  if (v.startsWith("https://") || v.startsWith("/")) return v;
  if (v.startsWith("http://localhost") || v.startsWith("http://127.0.0.1")) {
    return v;
  }
  return "";
}

const ALLOWED_BLOCK_TYPES = new Set([
  "text",
  "mv",
  "cards",
  "list",
  "steps",
  "table",
  "stats",
  "image",
  "carousel",
  "gallery",
  "note",
]);

function sanitizeBlock(block: unknown): Record<string, unknown> | null {
  if (!block || typeof block !== "object" || Array.isArray(block)) return null;
  const src = block as Record<string, unknown>;
  const type = typeof src.type === "string" ? src.type : "";
  if (!ALLOWED_BLOCK_TYPES.has(type)) return null;

  const out: Record<string, unknown> = { type };

  if (typeof src.heading === "string") {
    out.heading = sanitizePlainText(src.heading, 200);
  }
  if (typeof src.label === "string") {
    out.label = sanitizePlainText(src.label, 120);
  }
  if (typeof src.caption === "string") {
    out.caption = sanitizePlainText(src.caption, 300);
  }
  if (typeof src.text === "string") {
    out.text = sanitizePlainText(src.text, 4000);
  }
  if (typeof src.alt === "string") {
    out.alt = sanitizePlainText(src.alt, 200);
  }
  if (typeof src.src === "string") out.src = safeHttpUrl(src.src);
  if (typeof src.lede === "boolean") out.lede = src.lede;

  if (Array.isArray(src.body)) {
    out.body = src.body
      .filter((p): p is string => typeof p === "string")
      .map((p) => sanitizePlainText(p, 8000))
      .slice(0, 80);
  }

  if (Array.isArray(src.items)) {
    out.items = src.items.slice(0, 60).map((item) => {
      if (typeof item === "string") return sanitizePlainText(item, 1000);
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const clean: Record<string, unknown> = {};
      if (typeof row.title === "string") {
        clean.title = sanitizePlainText(row.title, 200);
      }
      if (typeof row.text === "string") {
        clean.text = sanitizePlainText(row.text, 2000);
      }
      if (typeof row.label === "string") {
        clean.label = sanitizePlainText(row.label, 120);
      }
      if (typeof row.value === "string") {
        clean.value = sanitizePlainText(row.value, 80);
      }
      if (typeof row.href === "string") clean.href = safeHttpUrl(row.href);
      if (typeof row.image === "string") clean.image = safeHttpUrl(row.image);
      if (typeof row.logo === "string") clean.logo = safeHttpUrl(row.logo);
      if (typeof row.src === "string") clean.src = safeHttpUrl(row.src);
      if (typeof row.alt === "string") {
        clean.alt = sanitizePlainText(row.alt, 200);
      }
      if (
        row.tone === "gold" ||
        row.tone === "silver" ||
        row.tone === "bronze"
      ) {
        clean.tone = row.tone;
      }
      return clean;
    }).filter(Boolean);
  }

  if (Array.isArray(src.columns)) {
    out.columns = src.columns
      .filter((c): c is string => typeof c === "string")
      .map((c) => sanitizePlainText(c, 80))
      .slice(0, 12);
  }

  if (Array.isArray(src.rows)) {
    out.rows = src.rows.slice(0, 100).map((row) =>
      Array.isArray(row)
        ? row
            .filter((c): c is string => typeof c === "string")
            .map((c) => sanitizePlainText(c, 500))
            .slice(0, 12)
        : [],
    );
  }

  return out;
}

function sanitizeMetadata(meta: unknown): Record<string, unknown> {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return {};
  const src = meta as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  if (typeof src.contentKey === "string") {
    const key = src.contentKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_/-]+/g, "")
      .slice(0, 120);
    if (key) out.contentKey = key;
  }
  if (typeof src.path === "string" && src.path.startsWith("/")) {
    out.path = src.path.replace(/[^\w\-/#?&=.]+/g, "").slice(0, 200);
  }
  // SEO metadata (extends Create / Edit content)
  if (typeof src.seoTitle === "string") {
    out.seoTitle = sanitizePlainText(src.seoTitle, 120);
  }
  if (typeof src.seoDescription === "string") {
    out.seoDescription = sanitizePlainText(src.seoDescription, 320);
  }
  if (typeof src.seoKeywords === "string") {
    out.seoKeywords = sanitizePlainText(src.seoKeywords, 200);
  }
  return out;
}

export function sanitizeCmsBody(body: unknown): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  const src = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  if (typeof src.tag === "string") out.tag = sanitizePlainText(src.tag, 80);
  if (Array.isArray(src.tags)) {
    out.tags = src.tags
      .filter((t): t is string => typeof t === "string")
      .map((t) => sanitizePlainText(t, 40))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (Array.isArray(src.hashtags)) {
    out.hashtags = src.hashtags
      .filter((t): t is string => typeof t === "string")
      .map((t) => sanitizePlainText(t, 40))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof src.date === "string") out.date = sanitizePlainText(src.date, 80);
  if (typeof src.dateRaw === "string") {
    out.dateRaw = sanitizePlainText(src.dateRaw, 32);
  }
  if (typeof src.venue === "string") {
    out.venue = sanitizePlainText(src.venue, 200);
  }
  if (typeof src.start === "string") {
    out.start = sanitizePlainText(src.start, 40);
  }
  if (typeof src.end === "string") out.end = sanitizePlainText(src.end, 40);
  if (typeof src.video === "string") out.video = safeHttpUrl(src.video);
  if (typeof src.videoSrc === "string") {
    out.videoSrc = safeHttpUrl(src.videoSrc);
  }

  if (Array.isArray(src.paragraphs)) {
    out.paragraphs = src.paragraphs
      .filter((p): p is string => typeof p === "string")
      .map((p) => sanitizePlainText(p, 8000))
      .slice(0, 80);
  }

  if (Array.isArray(src.images)) {
    out.images = src.images
      .filter(
        (img): img is Record<string, unknown> =>
          Boolean(img) && typeof img === "object",
      )
      .slice(0, 12)
      .map((img) => ({
        src: safeHttpUrl(img.src),
        alt:
          typeof img.alt === "string" ? sanitizePlainText(img.alt, 200) : "",
      }))
      .filter((img) => img.src);
  }

  if (Array.isArray(src.gallery)) {
    out.gallery = src.gallery
      .filter(
        (img): img is Record<string, unknown> =>
          Boolean(img) && typeof img === "object",
      )
      .slice(0, 24)
      .map((img) => ({
        src: safeHttpUrl(img.src),
        alt:
          typeof img.alt === "string" ? sanitizePlainText(img.alt, 200) : "",
      }))
      .filter((img) => img.src);
  }

  if (Array.isArray(src.links)) {
    out.links = src.links
      .filter(
        (link): link is Record<string, unknown> =>
          Boolean(link) && typeof link === "object",
      )
      .slice(0, 12)
      .map((link) => ({
        label:
          typeof link.label === "string"
            ? sanitizePlainText(link.label, 120)
            : "Link",
        href: safeHttpUrl(link.href),
      }))
      .filter((link) => link.href);
  }

  if (Array.isArray(src.blocks)) {
    out.blocks = src.blocks
      .slice(0, 40)
      .map(sanitizeBlock)
      .filter(Boolean);
  }

  return out;
}

export function sanitizeCmsMetadata(meta: unknown) {
  return sanitizeMetadata(meta);
}
