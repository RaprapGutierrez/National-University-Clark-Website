import type { Block } from "@/lib/content";
import { isSafeHref, isSafeImage } from "@/lib/cms/site-schema";

/**
 * Describes the editable parts of every page section ("block") from
 * lib/content.ts. The popup in the website editor builds its form from this,
 * and the server uses the same list to clean what is saved.
 */

export type BlockField = {
  id: string;
  label: string;
  kind: "text" | "area" | "lines" | "image" | "href" | "bool" | "tone";
  help?: string;
  /** Always saved as text, even when it is empty. */
  req?: boolean;
};

export type BlockSpec = {
  label: string;
  fields: BlockField[];
  items?: { itemLabel: string; fields: BlockField[]; max: number };
  /** The block is dropped when this field has nothing in it. */
  required?: string;
};

const heading: BlockField = { id: "heading", label: "Heading", kind: "text" };

const photoItems = {
  itemLabel: "Photo",
  max: 60,
  fields: [
    { id: "src", label: "Photo", kind: "image" },
    { id: "alt", label: "Short description of the photo", kind: "text", req: true },
  ] as BlockField[],
};

export const BLOCK_SPECS: Record<string, BlockSpec> = {
  text: {
    label: "Text",
    required: "body",
    fields: [
      heading,
      {
        id: "lede",
        label: "Show the first paragraph larger",
        kind: "bool",
      },
      {
        id: "body",
        label: "Paragraphs",
        kind: "lines",
        help: "One paragraph per line.",
      },
    ],
  },
  list: {
    label: "List",
    required: "items",
    fields: [
      heading,
      { id: "items", label: "Items", kind: "lines", help: "One item per line." },
    ],
  },
  note: {
    label: "Note",
    required: "text",
    fields: [{ id: "text", label: "Text", kind: "area" }],
  },
  image: {
    label: "Photo",
    required: "src",
    fields: [
      { id: "src", label: "Photo", kind: "image" },
      { id: "alt", label: "Short description of the photo", kind: "text", req: true },
      { id: "caption", label: "Caption (optional)", kind: "text" },
    ],
  },
  mv: {
    label: "Two columns",
    fields: [],
    items: {
      itemLabel: "Column",
      max: 6,
      fields: [
        { id: "label", label: "Small title", kind: "text", req: true },
        { id: "text", label: "Text", kind: "area", req: true },
      ],
    },
  },
  cards: {
    label: "Cards",
    fields: [heading],
    items: {
      itemLabel: "Card",
      max: 40,
      fields: [
        { id: "title", label: "Title", kind: "text", req: true },
        { id: "text", label: "Text", kind: "area" },
        { id: "href", label: "Link", kind: "href" },
        { id: "image", label: "Photo", kind: "image" },
        { id: "logo", label: "Logo", kind: "image" },
      ],
    },
  },
  steps: {
    label: "Steps",
    fields: [heading],
    items: {
      itemLabel: "Step",
      max: 20,
      fields: [
        { id: "title", label: "Title", kind: "text", req: true },
        { id: "text", label: "Text", kind: "area", req: true },
      ],
    },
  },
  stats: {
    label: "Results",
    fields: [heading],
    items: {
      itemLabel: "Result",
      max: 12,
      fields: [
        { id: "value", label: "Big number or word", kind: "text", req: true },
        { id: "label", label: "Words under it", kind: "text", req: true },
        { id: "tone", label: "Color bar on top", kind: "tone" },
      ],
    },
  },
  carousel: {
    label: "Photo slideshow",
    fields: [heading, { id: "label", label: "Name of the slideshow", kind: "text" }],
    items: photoItems,
  },
  gallery: {
    label: "Photo gallery",
    fields: [heading],
    items: photoItems,
  },
};

/* -------------------------------------------------------------------------- */
/*  Cleaning                                                                   */
/* -------------------------------------------------------------------------- */

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim().slice(0, max);
}

function obj(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function cleanValue(f: BlockField, value: unknown): unknown {
  switch (f.kind) {
    case "text": {
      const s = clean(value, 300);
      return s || (f.req ? "" : undefined);
    }
    case "area": {
      const s = clean(value, 3000);
      return s || (f.req ? "" : undefined);
    }
    case "href": {
      const s = clean(value, 500);
      return s && isSafeHref(s) ? s : undefined;
    }
    case "image": {
      const s = clean(value, 400);
      return s && isSafeImage(s) ? s : undefined;
    }
    case "bool":
      return value === true ? true : undefined;
    case "tone":
      return value === "gold" || value === "silver" || value === "bronze"
        ? value
        : undefined;
    case "lines": {
      const list = (Array.isArray(value) ? value : [])
        .map((v) => clean(v, 3000))
        .filter(Boolean)
        .slice(0, 60);
      return list.length > 0 ? list : undefined;
    }
  }
}

function cleanTable(r: Record<string, unknown>): Block | null {
  const columns = (Array.isArray(r.columns) ? r.columns : [])
    .map((c) => clean(c, 120))
    .slice(0, 12);
  if (columns.length === 0) return null;
  const rows = (Array.isArray(r.rows) ? r.rows : []).slice(0, 200).map((row) =>
    (Array.isArray(row) ? row : []).slice(0, 12).map((cell) => clean(cell, 500)),
  );
  const title = clean(r.heading, 300);
  return {
    type: "table",
    ...(title ? { heading: title } : {}),
    columns,
    rows,
  };
}

/** Takes anything and returns a safe block, or null when there is nothing worth keeping. */
export function cleanBlock(raw: unknown): Block | null {
  const r = obj(raw);
  const type = String(r.type ?? "");
  if (type === "table") return cleanTable(r);

  const spec = BLOCK_SPECS[type];
  if (!spec) return null;

  const out: Record<string, unknown> = { type };
  for (const f of spec.fields) {
    const v = cleanValue(f, r[f.id]);
    if (v !== undefined) out[f.id] = v;
  }

  if (spec.items) {
    const first = spec.items.fields[0].id;
    const items = (Array.isArray(r.items) ? r.items : [])
      .slice(0, spec.items.max)
      .map((item) => {
        const rec = obj(item);
        const o: Record<string, unknown> = {};
        for (const f of spec.items!.fields) {
          const v = cleanValue(f, rec[f.id]);
          if (v !== undefined) o[f.id] = v;
        }
        return o;
      })
      .filter((o) => Boolean(o[first]));
    if (items.length === 0) return null;
    out.items = items;
  }

  if (spec.required) {
    const v = out[spec.required];
    const has = Array.isArray(v) ? v.length > 0 : Boolean(v);
    if (!has) return null;
  }

  return out as unknown as Block;
}
