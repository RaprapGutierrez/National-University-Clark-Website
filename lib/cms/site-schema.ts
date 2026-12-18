import { aboutSections } from "@/lib/cms/site-sections/about";
import { academicOfficeSections } from "@/lib/cms/site-sections/academic-office";
import { admissionsSections } from "@/lib/cms/site-sections/admissions";
import { alumniSections } from "@/lib/cms/site-sections/alumni";
import { researchSections } from "@/lib/cms/site-sections/research";
import { studentLifeSections } from "@/lib/cms/site-sections/student-life";
import { APPLY_URL } from "@/lib/site";

/**
 * Describes every editable part of the website.
 * The same list builds the editor form in /admin/site AND gives the public
 * pages their backup text. To make a new section editable, add it here.
 */

export type SubField = {
  id: string;
  label: string;
  /** "lines" is a box where each line becomes one item of a list */
  type: "text" | "textarea" | "url" | "image" | "lines";
  help?: string;
};

export type SiteField =
  | {
      id: string;
      label: string;
      type: "text" | "textarea" | "url";
      help?: string;
      max?: number;
      /** When true, saving an empty box really empties it (for notices that can be hidden) */
      allowEmpty?: boolean;
    }
  | {
      id: string;
      label: string;
      type: "lines";
      help?: string;
    }
  | {
      id: string;
      label: string;
      type: "list";
      help?: string;
      itemLabel: string;
      fields: SubField[];
      maxItems: number;
    };

export type SiteSection = {
  id: string;
  page: string;
  title: string;
  help: string;
  /** Public page to refresh after saving */
  path: string;
  fields: SiteField[];
  defaults: Record<string, unknown>;
};

export type HomeHero = {
  badge: string;
  titleStart: string;
  titleHighlight: string;
  intro: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  slides: { src: string; alt: string }[];
};

export type HomeSchools = { kicker: string; title: string; text: string };

export type HomeApply = {
  kicker: string;
  title: string;
  text: string;
  steps: { title: string; text: string; href: string }[];
};

export type HomeCta = {
  heading: string;
  text: string;
  applyLabel: string;
  applyHref: string;
  contactLabel: string;
  contactHref: string;
  qrNote: string;
};

const homeSections: SiteSection[] = [
  {
    id: "home-hero",
    page: "Home page",
    title: "Top banner",
    help: "The big headline, the two buttons and the photo slideshow at the top of the home page.",
    path: "/",
    fields: [
      {
        id: "badge",
        label: "Small label above the headline",
        type: "text",
        max: 60,
      },
      {
        id: "titleStart",
        label: "Headline (white part)",
        type: "text",
        max: 120,
      },
      {
        id: "titleHighlight",
        label: "Headline (yellow part)",
        type: "text",
        max: 60,
        help: "The last words of the headline, shown in yellow with an underline.",
      },
      {
        id: "intro",
        label: "Paragraph under the headline",
        type: "textarea",
        max: 300,
      },
      {
        id: "primaryLabel",
        label: "Yellow button: text",
        type: "text",
        max: 40,
      },
      {
        id: "primaryHref",
        label: "Yellow button: link",
        type: "url",
        help: "A page on the site like /academics, or a full address starting with https://",
      },
      {
        id: "secondaryLabel",
        label: "Outline button: text",
        type: "text",
        max: 40,
      },
      { id: "secondaryHref", label: "Outline button: link", type: "url" },
      {
        id: "slides",
        label: "Slideshow photos",
        type: "list",
        itemLabel: "Photo",
        maxItems: 12,
        help: "Photos change by themselves every few seconds. Use the arrows to change the order.",
        fields: [
          { id: "src", label: "Photo", type: "image" },
          { id: "alt", label: "Short description of the photo", type: "text" },
        ],
      },
    ],
    defaults: {
      badge: "National University Clark",
      titleStart: "Education that works in the heart of",
      titleHighlight: "Central Luzon.",
      intro:
        "Study at NU Clark inside the Clark Freeport Zone. Explore our programs, apply online, and see life on campus.",
      primaryLabel: "Explore programs",
      primaryHref: "/academics",
      secondaryLabel: "Take the campus tour",
      secondaryHref: "/about/campus-tour",
      slides: [
        { src: "/campus.jpg", alt: "NU Clark campus building" },
        { src: "/student-1.jpg", alt: "NU Clark students at an orientation" },
        { src: "/student-2.jpg", alt: "NU Clark students smiling" },
        { src: "/student-3.jpg", alt: "NU Clark students in the cafeteria" },
        { src: "/student-4.jpg", alt: "NU Clark students in uniform" },
        { src: "/student-5.jpg", alt: "NU Clark students in the hallway" },
      ],
    } satisfies HomeHero,
  },
  {
    id: "home-portals",
    page: "Home page",
    title: "NU Quest, NUIS & NU Bills cards",
    help: "Design only. The words and buttons of these three cards are edited in the Admissions portal cards section.",
    path: "/",
    fields: [],
    defaults: {},
  },
  {
    id: "home-schools",
    page: "Home page",
    title: "Find your school (heading)",
    help: "The heading above the school cards. The cards themselves come from the Academics section, which we connect later.",
    path: "/",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "title", label: "Heading", type: "text", max: 80 },
      {
        id: "text",
        label: "Text under the heading",
        type: "textarea",
        max: 300,
        help: "Leave empty to keep the standard Academics introduction.",
      },
    ],
    defaults: {
      kicker: "Academics",
      title: "Find your school",
      text: "",
    } satisfies HomeSchools,
  },
  {
    id: "home-apply",
    page: "Home page",
    title: "How to apply",
    help: "The three steps from choosing a school to the first day.",
    path: "/",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "title", label: "Heading", type: "text", max: 80 },
      {
        id: "text",
        label: "Text under the heading",
        type: "textarea",
        max: 300,
      },
      {
        id: "steps",
        label: "Steps",
        type: "list",
        itemLabel: "Step",
        maxItems: 6,
        help: "Numbers 1, 2, 3 are added automatically.",
        fields: [
          { id: "title", label: "Step title", type: "text" },
          { id: "text", label: "Short description", type: "text" },
          { id: "href", label: "Link", type: "url" },
        ],
      },
    ],
    defaults: {
      kicker: "Admissions",
      title: "How to apply",
      text: "Three simple steps from choosing a school to your first day.",
      steps: [
        {
          title: "Choose your school",
          text: "Browse the schools and programs.",
          href: "/academics",
        },
        {
          title: "Prepare requirements",
          text: "See what to bring before you enroll.",
          href: "/admissions/requirements",
        },
        {
          title: "Apply online",
          text: "Submit your application in minutes.",
          href: APPLY_URL,
        },
      ],
    } satisfies HomeApply,
  },
  {
    id: "home-cta",
    page: "Home page",
    title: "Bottom call to action",
    help: "The blue box near the bottom with the Apply now button and the QR code.",
    path: "/",
    fields: [
      { id: "heading", label: "Heading", type: "text", max: 80 },
      { id: "text", label: "Paragraph", type: "textarea", max: 300 },
      { id: "applyLabel", label: "First button: text", type: "text", max: 40 },
      { id: "applyHref", label: "First button: link", type: "url" },
      {
        id: "contactLabel",
        label: "Second button: text",
        type: "text",
        max: 40,
      },
      { id: "contactHref", label: "Second button: link", type: "url" },
      { id: "qrNote", label: "Text under the QR code", type: "text", max: 60 },
    ],
    defaults: {
      heading: "Ready to become a Nationalian?",
      text: "Start your online application today, or scan the QR code with your phone.",
      applyLabel: "Apply now",
      applyHref: APPLY_URL,
      contactLabel: "Contact us",
      contactHref: "/about",
      qrNote: "Scan to apply",
    } satisfies HomeCta,
  },
];

/** Parts of the layout that have no words to edit, only a design. */
const layoutSections: SiteSection[] = [
  {
    id: "site-footer",
    page: "Home page",
    title: "Footer",
    help: "Design only. The footer links and badges are fixed. Use Every page to restyle it everywhere.",
    path: "/",
    fields: [],
    defaults: {},
  },
];

export const SITE_SECTIONS: SiteSection[] = [
  ...homeSections,
  ...layoutSections,
  ...admissionsSections,
  ...studentLifeSections,
  ...aboutSections,
  ...researchSections,
  ...alumniSections,
  ...academicOfficeSections,
];

export function getSection(id: string) {
  return SITE_SECTIONS.find((s) => s.id === id);
}

// ---------------------------------------------------------------------------
// Cleaning. Used when SAVING and when READING, so bad values never show up.
// ---------------------------------------------------------------------------

export function isSafeHref(value: string) {
  return (
    /^\/(?!\/)/.test(value) ||
    /^https?:\/\//i.test(value) ||
    /^mailto:/i.test(value) ||
    /^tel:/i.test(value) ||
    /^#/.test(value)
  );
}

export function isSafeImage(value: string) {
  return /^\/(?!\/)/.test(value) || /^https:\/\//i.test(value);
}

function str(value: unknown, max = 500) {
  if (typeof value !== "string") return "";
  // strip control characters, trim the ends
  // eslint-disable-next-line no-control-regex
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function cleanLines(value: unknown, maxItems = 30) {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => str(v, 800))
    .filter(Boolean)
    .slice(0, maxItems);
}

function hasValue(v: unknown) {
  return Array.isArray(v) ? v.length > 0 : Boolean(v);
}

function cleanSub(f: SubField, value: unknown): string | string[] {
  if (f.type === "lines") return cleanLines(value);
  const v = str(value, f.type === "textarea" ? 800 : 300);
  if (f.type === "url") return isSafeHref(v) ? v : "";
  if (f.type === "image") return isSafeImage(v) ? v : "";
  return v;
}

/**
 * Takes anything and returns a clean object with only the fields of the
 * section. Empty or invalid values are dropped so the backup text is used.
 */
export function cleanValues(
  section: SiteSection,
  input: unknown,
): Record<string, unknown> {
  const raw =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const out: Record<string, unknown> = {};

  for (const f of section.fields) {
    const value = raw[f.id];
    if (f.type === "list") {
      if (!Array.isArray(value)) continue;
      const items = value
        .slice(0, f.maxItems)
        .map((item) => {
          const rec =
            item && typeof item === "object"
              ? (item as Record<string, unknown>)
              : {};
          const cleaned: Record<string, string | string[]> = {};
          for (const sf of f.fields) cleaned[sf.id] = cleanSub(sf, rec[sf.id]);
          return cleaned;
        })
        // an item needs at least its first field
        .filter((item) => hasValue(item[f.fields[0].id]));
      if (items.length > 0) out[f.id] = items;
      continue;
    }
    if (f.type === "lines") {
      const lines = cleanLines(value);
      if (lines.length > 0) out[f.id] = lines;
      continue;
    }
    const v = str(value, f.max ?? 300);
    if (!v) {
      if (f.allowEmpty && typeof value === "string") out[f.id] = "";
      continue;
    }
    if (f.type === "url" && !isSafeHref(v)) continue;
    out[f.id] = v;
  }
  return out;
}

/** Saved values on top of the backup text. */
export function withDefaults(
  section: SiteSection,
  stored: unknown,
): Record<string, unknown> {
  return { ...section.defaults, ...cleanValues(section, stored) };
}
