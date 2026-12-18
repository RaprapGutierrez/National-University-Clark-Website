/**
 * Visual design layer for the existing Website editor.
 *
 * Design settings are kept separate from the words and photos of a section.
 * They are stored in the same site_content table under reserved keys, and are
 * turned into CSS by components/SiteDesignRenderer.tsx.
 *
 * This module is deliberately dependency-free and shared by the admin editor,
 * the API validation, and the public renderer.
 */

import { isSafeImage } from "@/lib/cms/site-schema";

export type Device = "desktop" | "tablet" | "mobile";

export const DEVICES: Device[] = ["desktop", "tablet", "mobile"];

export const FONT_OPTIONS = [
  "Arial",
  "Inter",
  "Roboto",
  "Poppins",
  "Montserrat",
  "Open Sans",
  "Lato",
  "Playfair Display",
  "Merriweather",
  "Source Sans 3",
  "Nunito",
  "Cinzel",
] as const;

export const TYPOGRAPHY_ROLES = [
  { id: "main-headings", label: "Main headings", selector: "h1" },
  { id: "section-headings", label: "Section headings", selector: "h2" },
  { id: "subheadings", label: "Subheadings", selector: "h3, h4" },
  { id: "paragraphs", label: "Paragraphs", selector: "p" },
  { id: "buttons", label: "Buttons", selector: "a, button" },
  { id: "navigation-links", label: "Navigation links", selector: "nav a" },
  { id: "captions", label: "Captions", selector: "figcaption, small" },
] as const;

export type TypographyRole = (typeof TYPOGRAPHY_ROLES)[number]["id"];

export const LAYOUTS = [
  { id: "full", label: "Full width" },
  { id: "two-column", label: "Two columns" },
  { id: "three-column", label: "Three columns" },
  { id: "four-column", label: "Four columns" },
  { id: "image-left", label: "Image left, text right" },
  { id: "image-right", label: "Text left, image right" },
  { id: "image-grid", label: "Image grid" },
  { id: "card-grid", label: "Card grid" },
  { id: "centered", label: "Centered content" },
  { id: "split", label: "Split screen" },
  { id: "asymmetric", label: "Asymmetrical" },
  { id: "text-over-image", label: "Text over image" },
] as const;

export type LayoutId = (typeof LAYOUTS)[number]["id"];

export const SHAPE_TYPES = [
  "rectangle",
  "rounded-rectangle",
  "circle",
  "oval",
  "triangle",
  "polygon",
  "blob",
  "wave",
  "curved-divider",
  "diagonal-divider",
  "line",
  "dots",
  "background",
] as const;

export type ShapeType = (typeof SHAPE_TYPES)[number];

export const SHAPE_PLACEMENTS = [
  "behind-text",
  "behind-images",
  "beside-content",
  "top",
  "bottom",
  "divider",
] as const;

export type ShapePlacement = (typeof SHAPE_PLACEMENTS)[number];

export type Typography = {
  fontFamily?: string;
  sizes?: Partial<Record<Device, number>>;
  weight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  align?: "left" | "center" | "right" | "justify";
  transform?: "none" | "uppercase" | "lowercase" | "capitalize";
  color?: string;
  /** Button-style fields (used by the "buttons" role presets). */
  background?: string;
  borderColor?: string;
  borderWidth?: number;
  radius?: number;
  paddingX?: number;
  paddingY?: number;
};

export type Shape = {
  id: string;
  type: ShapeType;
  placement: ShapePlacement;
  color: string;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  radius: number;
  borderColor: string;
  borderWidth: number;
  x: number;
  y: number;
  layer: number;
};

type SectionStyleCore = {
  hidden?: boolean;
  order?: number;
  layout?: LayoutId;
  width?: number;
  maxWidth?: number;
  height?: number;
  minHeight?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  columnGap?: number;
  rowGap?: number;
  contentAlign?: "start" | "center" | "end";
  verticalAlign?: "start" | "center" | "end";
  background?: string;
  backgroundImage?: string;
  borderColor?: string;
  borderWidth?: number;
  radius?: number;
};

/** Only the layout values that can safely be overridden per device. */
export type ResponsiveSectionStyle = Omit<SectionStyleCore, "order">;

export type SectionStyle = SectionStyleCore & {
  typography?: Partial<Record<TypographyRole, Typography>>;
  shapes?: Shape[];
  responsive?: Partial<Record<Device, ResponsiveSectionStyle>>;
};

export type CustomSection = {
  id: string;
  path: string;
  after?: string;
  title: string;
  text: string;
  image?: string;
  style: SectionStyle;
};

export type SiteDesign = {
  version: number;
  typography: Partial<Record<TypographyRole, Typography>>;
  sections: Record<string, SectionStyle>;
  customSections: CustomSection[];
  order: string[];
};

export const DESIGN_VERSION = 1;

export function emptySiteDesign(): SiteDesign {
  return {
    version: DESIGN_VERSION,
    typography: {},
    sections: {},
    customSections: [],
    order: [],
  };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function stringValue(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function idValue(value: unknown, fallback: string): string {
  const v = stringValue(value, 80);
  return /^[a-zA-Z0-9_-]+$/.test(v) ? v : fallback;
}

function numberValue(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
}

function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

function colorValue(value: unknown, fallback = ""): string {
  const v = stringValue(value, 32);
  return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v) ? v : fallback;
}

function fontValue(value: unknown, fallback = ""): string {
  const v = stringValue(value, 60);
  if (!v) return fallback;
  return /^[A-Za-z][A-Za-z0-9 ]*$/.test(v) ? v : fallback;
}

function imageValue(value: unknown): string | undefined {
  const v = stringValue(value, 400);
  return v && isSafeImage(v) ? v : undefined;
}

function cleanTypography(value: unknown): Typography {
  const raw = record(value);
  const out: Typography = {};
  const font = fontValue(raw.fontFamily);
  const sizesRaw = record(raw.sizes);
  const sizes: Partial<Record<Device, number>> = {};
  for (const device of DEVICES) {
    if (sizesRaw[device] === undefined) continue;
    sizes[device] = numberValue(sizesRaw[device], 8, 120, 16);
  }
  const color = colorValue(raw.color);
  if (font) out.fontFamily = font;
  if (Object.keys(sizes).length > 0) out.sizes = sizes;
  if (raw.weight !== undefined)
    out.weight = numberValue(raw.weight, 100, 900, 400);
  if (raw.lineHeight !== undefined)
    out.lineHeight = numberValue(raw.lineHeight, 0.8, 3, 1.5);
  if (raw.letterSpacing !== undefined)
    out.letterSpacing = numberValue(raw.letterSpacing, -5, 20, 0);
  if (raw.align !== undefined)
    out.align = oneOf(
      raw.align,
      ["left", "center", "right", "justify"] as const,
      "left",
    );
  if (raw.transform !== undefined)
    out.transform = oneOf(
      raw.transform,
      ["none", "uppercase", "lowercase", "capitalize"] as const,
      "none",
    );
  if (color) out.color = color;
  const background = colorValue(raw.background);
  const borderColor = colorValue(raw.borderColor);
  if (background) out.background = background;
  if (borderColor) out.borderColor = borderColor;
  if (raw.borderWidth !== undefined)
    out.borderWidth = numberValue(raw.borderWidth, 0, 10, 0);
  if (raw.radius !== undefined) out.radius = numberValue(raw.radius, 0, 60, 0);
  if (raw.paddingX !== undefined)
    out.paddingX = numberValue(raw.paddingX, 0, 48, 0);
  if (raw.paddingY !== undefined)
    out.paddingY = numberValue(raw.paddingY, 0, 32, 0);
  return out;
}

const ALIGN = ["start", "center", "end"] as const;

function cleanShape(value: unknown, index: number): Shape | null {
  const raw = record(value);
  const id = idValue(raw.id, `shape-${index + 1}`);
  return {
    id,
    type: oneOf(raw.type, SHAPE_TYPES, "rounded-rectangle"),
    placement: oneOf(raw.placement, SHAPE_PLACEMENTS, "behind-text"),
    color: colorValue(raw.color, "#f5c518"),
    width: numberValue(raw.width, 20, 1200, 220),
    height: numberValue(raw.height, 2, 900, 160),
    rotation: numberValue(raw.rotation, -360, 360, 0),
    opacity: numberValue(raw.opacity, 0.05, 1, 0.5),
    radius: numberValue(raw.radius, 0, 300, 0),
    borderColor: colorValue(raw.borderColor, "#2f54b0"),
    borderWidth: numberValue(raw.borderWidth, 0, 20, 0),
    x: numberValue(raw.x, -100, 100, 0),
    y: numberValue(raw.y, -100, 100, 0),
    layer: numberValue(raw.layer, -10, 10, 0),
  };
}

function cleanSectionStyle(value: unknown): SectionStyle {
  const raw = record(value);
  const out: SectionStyle = {};
  // Keep an explicit `false` too: a per-device override may need to *show*
  // a section that is hidden on desktop.
  if (raw.hidden !== undefined) out.hidden = raw.hidden === true;
  if (raw.order !== undefined) out.order = numberValue(raw.order, 0, 500, 0);
  if (raw.layout !== undefined)
    out.layout = oneOf(
      raw.layout,
      LAYOUTS.map((l) => l.id),
      "full",
    );
  const numbers: [keyof SectionStyle, number, number, number][] = [
    ["width", 10, 100, 100],
    ["maxWidth", 320, 1600, 1200],
    ["height", 0, 1200, 0],
    ["minHeight", 0, 1200, 0],
    ["paddingTop", 0, 240, 0],
    ["paddingBottom", 0, 240, 0],
    ["paddingLeft", 0, 240, 0],
    ["paddingRight", 0, 240, 0],
    ["columnGap", 0, 120, 24],
    ["rowGap", 0, 120, 24],
    ["borderWidth", 0, 20, 0],
    ["radius", 0, 120, 0],
  ];
  for (const [key, min, max, fallback] of numbers) {
    if (raw[key] !== undefined) {
      // The fields are all numeric; the cast only narrows after validation.
      (out as unknown as Record<string, unknown>)[key] = numberValue(
        raw[key],
        min,
        max,
        fallback,
      );
    }
  }
  if (raw.contentAlign !== undefined)
    out.contentAlign = oneOf(raw.contentAlign, ALIGN, "start");
  if (raw.verticalAlign !== undefined)
    out.verticalAlign = oneOf(raw.verticalAlign, ALIGN, "start");
  const background = colorValue(raw.background);
  const backgroundImage = imageValue(raw.backgroundImage);
  const borderColor = colorValue(raw.borderColor);
  if (background) out.background = background;
  if (backgroundImage) out.backgroundImage = backgroundImage;
  if (borderColor) out.borderColor = borderColor;

  const responsiveRaw = record(raw.responsive);
  const responsive: Partial<Record<Device, ResponsiveSectionStyle>> = {};
  for (const device of DEVICES) {
    if (responsiveRaw[device] === undefined) continue;
    const cleaned = cleanSectionStyle({
      ...record(responsiveRaw[device]),
      responsive: undefined,
    });
    const value: ResponsiveSectionStyle = {};
    const keys: (keyof ResponsiveSectionStyle)[] = [
      "hidden",
      "layout",
      "width",
      "maxWidth",
      "height",
      "minHeight",
      "paddingTop",
      "paddingBottom",
      "paddingLeft",
      "paddingRight",
      "columnGap",
      "rowGap",
      "contentAlign",
      "verticalAlign",
      "background",
      "backgroundImage",
      "borderColor",
      "borderWidth",
      "radius",
    ];
    for (const key of keys) {
      if (cleaned[key] !== undefined)
        (value as Record<string, unknown>)[key] = cleaned[key];
    }
    if (Object.keys(value).length > 0) responsive[device] = value;
  }
  if (Object.keys(responsive).length > 0) out.responsive = responsive;

  const typographyRaw = record(raw.typography);
  const typography: Partial<Record<TypographyRole, Typography>> = {};
  for (const role of TYPOGRAPHY_ROLES) {
    if (typographyRaw[role.id] === undefined) continue;
    typography[role.id] = cleanTypography(typographyRaw[role.id]);
  }
  if (Object.keys(typography).length > 0) out.typography = typography;

  if (Array.isArray(raw.shapes)) {
    const shapes = raw.shapes
      .slice(0, 20)
      .map(cleanShape)
      .filter((shape): shape is Shape => shape !== null);
    if (shapes.length > 0) out.shapes = shapes;
  }
  return out;
}

function cleanCustomSection(
  value: unknown,
  index: number,
): CustomSection | null {
  const raw = record(value);
  const title = stringValue(raw.title, 120);
  const text = stringValue(raw.text, 1600);
  const path = stringValue(raw.path, 120);
  if (!title && !text) return null;
  const style = cleanSectionStyle(raw.style);
  const image = imageValue(raw.image);
  return {
    id: idValue(raw.id, `custom-section-${index + 1}`),
    path: path || "/",
    after: typeof raw.after === "string" ? idValue(raw.after, "") : undefined,
    title: title || "New section",
    text,
    ...(image ? { image } : {}),
    style,
  };
}

/** Server-side validation. Invalid values are dropped, never passed to CSS. */
export function cleanSiteDesign(input: unknown): SiteDesign {
  const raw = record(input);
  const typographyRaw = record(raw.typography);
  const typography: Partial<Record<TypographyRole, Typography>> = {};
  for (const role of TYPOGRAPHY_ROLES) {
    if (typographyRaw[role.id] === undefined) continue;
    typography[role.id] = cleanTypography(typographyRaw[role.id]);
  }

  const sectionsRaw = record(raw.sections);
  const sections: Record<string, SectionStyle> = {};
  for (const [id, value] of Object.entries(sectionsRaw).slice(0, 200)) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) continue;
    sections[id] = cleanSectionStyle(value);
  }

  const customSections = Array.isArray(raw.customSections)
    ? raw.customSections
        .slice(0, 30)
        .map(cleanCustomSection)
        .filter((section): section is CustomSection => section !== null)
    : [];

  const order = Array.isArray(raw.order)
    ? raw.order
        .slice(0, 200)
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.slice(0, 80))
        .filter((id, index, all) => all.indexOf(id) === index)
    : [];

  return {
    version: DESIGN_VERSION,
    typography,
    sections,
    customSections,
    order,
  };
}

function fontStack(font: string | undefined): string | undefined {
  if (!font) return undefined;
  return `"${font}", Arial, sans-serif`;
}

/** Desktop is the base rule; tablet and mobile get their own media query. */
export function deviceMedia(device: Device): string | null {
  if (device === "tablet") return "(min-width:641px) and (max-width:1024px)";
  if (device === "mobile") return "(max-width:640px)";
  return null;
}

function typographyCss(
  selector: string,
  type: Typography | undefined,
  media?: Device,
  /** Sitewide rules must not force ink color — that paints navy text onto navy heroes. */
  opts: { includeColor?: boolean; important?: boolean } = {},
): string {
  if (!type) return "";
  const includeColor = opts.includeColor !== false;
  const rules: string[] = [];
  const family = fontStack(type.fontFamily);
  if (family) rules.push(`font-family:${family}`);
  const size = media && type.sizes ? type.sizes[media] : type.sizes?.desktop;
  if (size !== undefined) rules.push(`font-size:${size}px`);
  if (media === undefined) {
    if (type.weight !== undefined) rules.push(`font-weight:${type.weight}`);
    if (type.lineHeight !== undefined)
      rules.push(`line-height:${type.lineHeight}`);
    if (type.letterSpacing !== undefined)
      rules.push(`letter-spacing:${type.letterSpacing}px`);
    if (type.align) rules.push(`text-align:${type.align}`);
    if (type.transform && type.transform !== "none")
      rules.push(`text-transform:${type.transform}`);
    if (includeColor && type.color)
      rules.push(`color:${type.color}${opts.important ? "!important" : ""}`);
    if (includeColor && type.background)
      rules.push(`background-color:${type.background}`);
    if (type.borderWidth && type.borderColor)
      rules.push(`border:${type.borderWidth}px solid ${type.borderColor}`);
    if (type.radius !== undefined) rules.push(`border-radius:${type.radius}px`);
    if (type.paddingX !== undefined || type.paddingY !== undefined)
      rules.push(`padding:${type.paddingY ?? 0}px ${type.paddingX ?? 0}px`);
  }
  return rules.length > 0 ? `${selector}{${rules.join(";")}}` : "";
}

function layoutCss(layout: LayoutId | undefined): string {
  switch (layout) {
    case "two-column":
      return "display:grid;grid-template-columns:repeat(2,minmax(0,1fr))";
    case "three-column":
      return "display:grid;grid-template-columns:repeat(3,minmax(0,1fr))";
    case "four-column":
      return "display:grid;grid-template-columns:repeat(4,minmax(0,1fr))";
    case "image-left":
    case "image-right":
    case "split":
      return "display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center";
    case "image-grid":
      return "display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))";
    case "card-grid":
      return "display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))";
    case "centered":
      return "display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center";
    case "asymmetric":
      return "display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,.7fr)";
    case "text-over-image":
      return "position:relative;isolation:isolate;display:grid;place-items:center";
    case "full":
    default:
      return "display:block";
  }
}

/**
 * Sensible automatic device behaviour for multi-column layouts, used only
 * when the administrator has not set their own layout for that device:
 * three/four-column and card grids become two columns on tablet and one
 * column on mobile; two-column/split/image layouts stack on mobile.
 */
function defaultDeviceLayoutCss(
  layout: LayoutId | undefined,
  device: Device,
): string {
  if (!layout || device === "desktop") return "";
  const cols = (n: number) =>
    `display:grid;grid-template-columns:repeat(${n},minmax(0,1fr))`;
  if (device === "tablet") {
    if (
      layout === "three-column" ||
      layout === "four-column" ||
      layout === "card-grid"
    )
      return cols(2);
    return "";
  }
  // mobile
  switch (layout) {
    case "two-column":
    case "three-column":
    case "four-column":
    case "image-left":
    case "image-right":
    case "image-grid":
    case "card-grid":
    case "split":
    case "asymmetric":
      return cols(1);
    default:
      return "";
  }
}

function shapeCss(shape: Shape): string {
  const anchored = (position: ShapePlacement) =>
    position === "top" || position === "bottom"
      ? `left:calc(50% + ${shape.x}%);${position}:${shape.y}%`
      : `left:calc(${position === "beside-content" ? "100%" : "50%"} + ${shape.x}%);top:calc(50% + ${shape.y}%)`;
  const rules = [
    `position:absolute`,
    `pointer-events:none`,
    `user-select:none`,
    anchored(shape.placement),
    `width:${shape.width}px`,
    `height:${shape.height}px`,
    `transform:translate(-50%,-50%) rotate(${shape.rotation}deg)`,
    `opacity:${shape.opacity}`,
    `z-index:${shape.layer}`,
  ];
  if (shape.radius) rules.push(`border-radius:${shape.radius}px`);
  if (shape.borderWidth)
    rules.push(`border:${shape.borderWidth}px solid ${shape.borderColor}`);
  switch (shape.type) {
    case "circle":
      rules.push("border-radius:50%");
      break;
    case "oval":
      rules.push("border-radius:50%/35%");
      break;
    case "rounded-rectangle":
      if (!shape.radius) rules.push("border-radius:24px");
      break;
    case "triangle":
      rules.push(
        "background:transparent",
        `border-left:${shape.width / 2}px solid transparent`,
        `border-right:${shape.width / 2}px solid transparent`,
        `border-bottom:${shape.height}px solid ${shape.color}`,
      );
      break;
    case "polygon":
      rules.push(
        `background:${shape.color}`,
        "clip-path:polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)",
      );
      break;
    case "blob":
      rules.push(
        `background:${shape.color}`,
        "border-radius:55% 45% 62% 38% / 45% 55% 40% 60%",
      );
      break;
    case "wave":
      rules.push(
        `background:${shape.color}`,
        "border-radius:50% 50% 0 0 / 30% 30% 0 0",
      );
      break;
    case "curved-divider":
      rules.push(
        `background:${shape.color}`,
        "border-radius:0 0 100% 100% / 0 0 60% 60%",
      );
      break;
    case "diagonal-divider":
      rules.push(
        `background:${shape.color}`,
        "clip-path:polygon(0 0,100% 0,100% 35%,0 100%)",
      );
      break;
    case "line":
      rules.push(
        `background:${shape.color}`,
        `height:${Math.max(1, shape.height)}px`,
      );
      break;
    case "dots":
      rules.push(
        "background:transparent",
        `background-image:radial-gradient(${shape.color} 30%,transparent 31%)`,
        "background-size:18px 18px",
      );
      break;
    case "background":
    case "rectangle":
    default:
      rules.push(`background:${shape.color}`);
      break;
  }
  return rules.join(";");
}

function sectionRules(
  style: SectionStyle,
  includeDefaultLayout = true,
): string[] {
  const rules: string[] =
    includeDefaultLayout || style.layout ? [layoutCss(style.layout)] : [];
  if (style.order !== undefined) rules.push(`order:${style.order}`);
  if (style.width !== undefined) rules.push(`width:${style.width}%`);
  if (style.maxWidth !== undefined) rules.push(`max-width:${style.maxWidth}px`);
  if (style.height !== undefined) rules.push(`height:${style.height}px`);
  if (style.minHeight !== undefined)
    rules.push(`min-height:${style.minHeight}px`);
  const padding: [string, number | undefined][] = [
    ["padding-top", style.paddingTop],
    ["padding-bottom", style.paddingBottom],
    ["padding-left", style.paddingLeft],
    ["padding-right", style.paddingRight],
  ];
  for (const [key, value] of padding) {
    if (value !== undefined) rules.push(`${key}:${value}px`);
  }
  if (style.columnGap !== undefined)
    rules.push(`column-gap:${style.columnGap}px`);
  if (style.rowGap !== undefined) rules.push(`row-gap:${style.rowGap}px`);
  if (style.contentAlign) rules.push(`justify-content:${style.contentAlign}`);
  if (style.verticalAlign) rules.push(`align-items:${style.verticalAlign}`);
  if (style.background) rules.push(`background-color:${style.background}`);
  if (style.backgroundImage)
    rules.push(
      `background-image:url("${style.backgroundImage}")`,
      "background-size:cover",
      "background-position:center",
    );
  if (style.borderWidth && style.borderColor)
    rules.push(`border:${style.borderWidth}px solid ${style.borderColor}`);
  if (style.radius) rules.push(`border-radius:${style.radius}px`);
  if (style.hidden) rules.push("display:none!important");
  return rules;
}

/**
 * Prefix every part of a multi-selector (e.g. "h3, h4") with the base, so a
 * per-section rule like `body [data-section] h3, h4` does not leak its second
 * part onto the whole page.
 */
function scopedRoles(base: string, selector: string): string {
  return selector
    .split(",")
    .map((part) => `${base} ${part.trim()}`)
    .join(",");
}

function pushRule(out: string[], css: string) {
  if (css) out.push(css);
}

/** Generates scoped CSS. Only values already validated by cleanSiteDesign reach here. */
export function siteDesignCss(design: SiteDesign, scope = "body"): string {
  const out: string[] = [];
  for (const role of TYPOGRAPHY_ROLES) {
    const selector = scopedRoles(scope, role.selector);
    const type = design.typography[role.id];
    // Fonts/sizes sitewide are fine; colors stay section-scoped so navy heroes keep white type.
    pushRule(
      out,
      typographyCss(selector, type, undefined, { includeColor: false }),
    );
  }

  for (const [id, style] of Object.entries(design.sections)) {
    const selector = `${scope} [data-cms-design-section="${id}"]`;
    out.push(`${selector}{${sectionRules(style).join(";")}}`);
    if (style.layout === "image-right" || style.layout === "split") {
      out.push(`${selector} [data-design-media]{order:2}`);
      out.push(`${selector} [data-design-copy]{order:1}`);
    }

    for (const device of DEVICES) {
      const media = deviceMedia(device);
      if (!media) continue;
      const responsive = style.responsive?.[device];
      const defaultCss = responsive?.layout
        ? ""
        : defaultDeviceLayoutCss(style.layout, device);
      if (defaultCss) out.push(`@media ${media}{${selector}{${defaultCss}}}`);
      if (responsive) {
        const rules = sectionRules(responsive, false);
        if (rules.length > 0)
          out.push(`@media ${media}{${selector}{${rules.join(";")}}}`);
        if (
          responsive.layout === "image-right" ||
          responsive.layout === "split"
        ) {
          out.push(`@media ${media}{${selector} [data-design-media]{order:2}}`);
          out.push(`@media ${media}{${selector} [data-design-copy]{order:1}}`);
        }
      }
      for (const role of TYPOGRAPHY_ROLES) {
        const css = typographyCss(
          scopedRoles(selector, role.selector),
          style.typography?.[role.id],
          device,
        );
        if (css) out.push(`@media ${media}{${css}}`);
      }
    }

    for (const role of TYPOGRAPHY_ROLES) {
      pushRule(
        out,
        typographyCss(
          scopedRoles(selector, role.selector),
          style.typography?.[role.id],
          undefined,
          { important: true },
        ),
      );
    }

    for (const shape of style.shapes ?? []) {
      out.push(
        `${selector} [data-design-shape="${shape.id}"]{${shapeCss(shape)}}`,
      );
    }
  }

  for (const section of design.customSections) {
    const selector = `${scope} [data-cms-design-section="${section.id}"]`;
    // Added sections get the full section styling (padding, background,
    // borders, hide, …), not just their layout and photo.
    const rules = sectionRules({
      ...section.style,
      layout: section.style.layout ?? "centered",
    });
    if (section.image)
      rules.push(
        `background-image:url("${section.image}")`,
        "background-size:cover",
        "background-position:center",
      );
    out.push(`${selector}{${rules.join(";")}}`);

    for (const role of TYPOGRAPHY_ROLES) {
      pushRule(
        out,
        typographyCss(
          scopedRoles(selector, role.selector),
          section.style.typography?.[role.id],
          undefined,
          { important: true },
        ),
      );
      for (const device of DEVICES) {
        const media = deviceMedia(device);
        if (!media) continue;
        const css = typographyCss(
          scopedRoles(selector, role.selector),
          section.style.typography?.[role.id],
          device,
        );
        if (css) out.push(`@media ${media}{${css}}`);
      }
    }

    for (const device of DEVICES) {
      const media = deviceMedia(device);
      if (!media) continue;
      const responsive = section.style.responsive?.[device];
      const defaultCss = responsive?.layout
        ? ""
        : defaultDeviceLayoutCss(section.style.layout, device);
      if (defaultCss) out.push(`@media ${media}{${selector}{${defaultCss}}}`);
      if (responsive) {
        const rules = sectionRules(responsive, false);
        if (rules.length > 0)
          out.push(`@media ${media}{${selector}{${rules.join(";")}}}`);
      }
    }

    for (const shape of section.style.shapes ?? []) {
      out.push(
        `${selector} [data-design-shape="${shape.id}"]{${shapeCss(shape)}}`,
      );
    }
  }

  for (const role of TYPOGRAPHY_ROLES) {
    for (const device of DEVICES) {
      const media = deviceMedia(device);
      if (!media) continue;
      const css = typographyCss(
        scopedRoles(scope, role.selector),
        design.typography[role.id],
        device,
        { includeColor: false },
      );
      if (css) out.push(`@media ${media}{${css}}`);
    }
  }

  out.push(`${scope} [data-cms-design-section]{scroll-margin-top:6rem}`);
  out.push(
    `${scope} [data-design-shape]{pointer-events:none;user-select:none}`,
  );
  // Locked brand heroes and navy surfaces keep page colors (white on navy).
  out.push(
    `${scope} [data-cms-design-lock] :is(h1,h2,h3,h4,h5,h6,p,a,button,span,li):not([class*="text-gold"]):not([class*="text-navy"]):not([class*="text-royal"]):not([class*="text-slate"]),${scope} .bg-navy :is(h1,h2,h3,h4,h5,h6,p):not([class*="text-gold"]):not([class*="text-navy"]):not([class*="text-royal"]):not([class*="text-slate"]){color:inherit!important}`,
  );
  return out.join("\n");
}

/** Google Fonts stylesheet URL for the fonts selected in the design. */
export function fontStylesheetUrl(design: SiteDesign): string | null {
  const names = new Set<string>();
  const add = (value: string | undefined) => {
    const font = fontValue(value ?? "");
    if (font && font !== "Arial") names.add(font);
  };
  for (const type of Object.values(design.typography)) add(type?.fontFamily);
  for (const style of Object.values(design.sections)) {
    for (const type of Object.values(style.typography ?? {}))
      add(type?.fontFamily);
  }
  for (const section of design.customSections) {
    for (const type of Object.values(section.style.typography ?? {}))
      add(type?.fontFamily);
  }
  if (names.size === 0) return null;
  const family = Array.from(names)
    .map((name) => `${name.replace(/ /g, "+")}:wght@400;500;600;700;800`)
    .join("&family=");
  return `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
}

/** Merge site-wide design with one page's design (page wins). */
export function mergeSiteDesign(
  site: SiteDesign,
  page: SiteDesign,
): SiteDesign {
  const typography: Partial<Record<TypographyRole, Typography>> = {
    ...site.typography,
  };
  for (const role of TYPOGRAPHY_ROLES) {
    const value = page.typography[role.id];
    if (value) typography[role.id] = { ...typography[role.id], ...value };
  }
  const sections: Record<string, SectionStyle> = { ...site.sections };
  for (const [id, value] of Object.entries(page.sections)) {
    sections[id] = {
      ...sections[id],
      ...value,
      typography: {
        ...sections[id]?.typography,
        ...value.typography,
      },
      responsive: {
        ...sections[id]?.responsive,
        ...value.responsive,
      },
    };
  }
  return {
    version: DESIGN_VERSION,
    typography,
    sections,
    customSections: [...site.customSections, ...page.customSections],
    order: Array.from(new Set([...site.order, ...page.order])),
  };
}

export function newShape(index: number): Shape {
  return {
    id: `shape-${Date.now().toString(36)}-${index}`,
    type: "rounded-rectangle",
    placement: "behind-text",
    color: "#f5c518",
    width: 220,
    height: 160,
    rotation: 0,
    opacity: 0.4,
    radius: 0,
    borderColor: "#2f54b0",
    borderWidth: 0,
    x: 0,
    y: 0,
    layer: 0,
  };
}
