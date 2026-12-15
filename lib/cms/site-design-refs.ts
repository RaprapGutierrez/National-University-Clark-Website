import type { SiteSection } from "@/lib/cms/site-schema";

/**
 * Small fingerprints used by the public renderer to find which part of a page
 * belongs to a CMS section. They are text and image paths only — no design
 * markup or arbitrary HTML is sent to the browser.
 */

export type SectionRef = {
  id: string;
  title: string;
  texts: string[];
  images: string[];
};

const norm = (value: string) => value.replace(/\s+/g, " ").trim();

function pushValue(value: unknown, out: string[], image: boolean) {
  if (typeof value === "string") {
    const text = norm(value);
    if (text) out.push(text);
    return;
  }
  if (!Array.isArray(value)) return;
  for (const item of value) {
    if (typeof item === "string") {
      const text = norm(item);
      if (text) out.push(text);
      continue;
    }
    if (!item || typeof item !== "object") continue;
    for (const sub of Object.values(item as Record<string, unknown>)) {
      if (typeof sub === "string") {
        const text = norm(sub);
        if (text) out.push(text);
      }
    }
  }
  void image;
}

export function sectionRef(
  section: SiteSection,
  values: Record<string, unknown>,
): SectionRef {
  const texts: string[] = [];
  const images: string[] = [];
  for (const field of section.fields) {
    const value = values[field.id];
    // Top-level fields are only text/textarea/url/lines/list (see SiteField
    // in site-schema.ts); images exist solely as subfields of a list field.
    const isImage =
      field.type === "list" &&
      field.fields.some((sub) => sub.type === "image");
    if (isImage) pushValue(value, images, true);
    else pushValue(value, texts, false);
  }
  return {
    id: section.id,
    title: section.title,
    texts: Array.from(new Set(texts)).slice(0, 40),
    images: Array.from(new Set(images)).slice(0, 20),
  };
}

export function imagePath(src: string): string {
  try {
    const url = new URL(src, "http://design.local");
    if (url.pathname === "/_next/image")
      return imagePath(url.searchParams.get("url") ?? "");
    return url.origin === "http://design.local" ? url.pathname : url.href;
  } catch {
    return src;
  }
}
