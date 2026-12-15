"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { BlocksEditModal } from "@/components/admin/BlocksEditModal";
import { PostEditModal } from "@/components/admin/PostEditModal";
import { sections as siteSections } from "@/lib/site";
import {
  SITE_SECTIONS,
  type SiteField,
  type SubField,
} from "@/lib/cms/site-schema";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import SiteDesignEditor from "@/components/admin/SiteDesignEditor";

type Values = Record<string, unknown>;
type ListItem = Record<string, unknown>;
type Section = (typeof SITE_SECTIONS)[number];
type SectionData = { values: Values; customized: boolean };
type Data = Record<string, SectionData>;
type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};

/** Words and photos changed on one page ("edit anything"). */
type Ov = { texts: Record<string, string>; images: Record<string, string> };
type OvState = { page: Ov; site: Ov };
type Scope = "page" | "site";
const EMPTY_OV: Ov = { texts: {}, images: {} };
const NO_OV: OvState = { page: EMPTY_OV, site: EMPTY_OV };

/** The widths the website is drawn at in each preview device, like real screens. */
const DESKTOP_WIDTH = 1440;
const TABLET_WIDTH = 768;
const MOBILE_WIDTH = 390;

/* -------------------------------------------------------------------------- */
/*  Navigation + routes                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Top navigation. `key` is matched against `section.page` (letters only,
 * lowercase). `path` is the live page shown in the preview.
 */
const NAV = [
  { key: "home", label: "Home", path: "/" },
  { key: "academics", label: "Academics", path: "/academics" },
  { key: "admission", label: "Admission", path: "/admissions" },
  { key: "studentlife", label: "Student Life", path: "/student-life" },
  { key: "about", label: "About", path: "/about" },
  { key: "research", label: "Research", path: "/research" },
  { key: "alumni", label: "Alumni", path: "/alumni" },
  { key: "news", label: "News", path: "/news" },
] as const;

type NavKey = (typeof NAV)[number]["key"];

/**
 * Which live page a section belongs to. If a section is not listed here it
 * belongs to the main page of its nav item (see NAV above).
 *
 * Example:
 *   "student-life-organizations": "/student-life/organizations",
 */
const SECTION_ROUTES: Record<string, string> = {
  "academic-office": "/academics/office-of-the-academic-director",
};

/**
 * Extra sub-pages to show in the second row of buttons, even if they have no
 * editable section yet.
 *
 * Example:
 *   studentlife: [{ label: "Organizations", path: "/student-life/organizations" }],
 */
const SUBPAGES: Partial<Record<NavKey, { label: string; path: string }[]>> = {};

/** Posts where one click on the text OR the photo opens the whole post. */
const ONE_EDIT_SECTIONS = new Set(["research-researchers"]);

const pathOf = (r: string) =>
  r.split(/[?#]/)[0].replace(/(.)\/+$/, "$1") || "/";

/**
 * Pages you can look at here but not edit, because they are edited somewhere
 * else. The schools and programs under /academics/ are edited in Programs, so
 * only the main /academics page can be edited in this editor.
 */
const VIEW_ONLY_PREFIXES = ["/academics/"];
// A page that has its own section in SECTION_ROUTES stays editable
const EDITABLE_PAGES = Object.values(SECTION_ROUTES).map((r) => pathOf(r));
const isViewOnly = (p: string) =>
  !EDITABLE_PAGES.includes(p) &&
  VIEW_ONLY_PREFIXES.some((x) => p.startsWith(x));

function navKeyFor(page: string): NavKey | null {
  const p = page.toLowerCase().replace(/[^a-z]/g, "");
  return NAV.find((n) => p.includes(n.key))?.key ?? null;
}

function navKeyForPath(p: string): NavKey | null {
  if (p === "/") return "home";
  const m = NAV.filter((n) => n.key !== "home").find(
    (n) => p === n.path || p.startsWith(n.path + "/"),
  );
  return m?.key ?? null;
}

function sectionRoute(s: Section): string | null {
  return SECTION_ROUTES[s.id] ? pathOf(SECTION_ROUTES[s.id]) : null;
}

/** The groups of pages in lib/site.ts (shown as the second row of buttons). */
const SITE_GROUP: Partial<Record<NavKey, string>> = {
  academics: "academics",
  admission: "admissions",
  studentlife: "student-life",
  about: "about",
};

/**
 * Finds the sections whose words or photos are really on the live page.
 * This is how every sub-page becomes editable without listing it by hand.
 */
function detectSections(doc: Document, data: Data): string[] {
  const clone = doc.body.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll("script,style,noscript,template")
    .forEach((n) => n.remove());
  const pageText = norm(clone.textContent ?? "");
  const imgs = new Set(
    Array.from(doc.querySelectorAll("img")).map((i) =>
      imagePath(
        i.getAttribute("data-cms-orig-src") ?? i.getAttribute("src") ?? "",
      ),
    ),
  );

  const ids: string[] = [];
  for (const s of SITE_SECTIONS) {
    const d = data[s.id];
    if (!d) continue;
    let strong = 0;
    let weak = 0;
    for (const e of collectEntries(s, d.values)) {
      if (e.image) {
        if (imgs.has(imagePath(e.text))) strong++;
        continue;
      }
      if (e.text.length >= 10 && pageText.includes(e.text)) strong++;
      else if (e.text.length >= 4 && pageText.includes(e.text)) weak++;
    }
    if (strong >= 1 || weak >= 3) ids.push(s.id);
  }
  return ids;
}

async function fetchAllSections(): Promise<Data> {
  // One request for everything, when the server supports it.
  try {
    const res = await adminFetch("/api/admin/site-content?all=1");
    if (res.ok) {
      const json = await res.json();
      if (json?.items) return json.items as Data;
    }
  } catch {
    /* fall back below */
  }
  const rows = await Promise.all(
    SITE_SECTIONS.map(async (s) => {
      const res = await adminFetch(`/api/admin/site-content?id=${s.id}`);
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || `Could not load “${s.title}”.`);
      return [
        s.id,
        { values: json.values as Values, customized: Boolean(json.customized) },
      ] as const;
    }),
  );
  return Object.fromEntries(rows);
}

/* -------------------------------------------------------------------------- */
/*  Matching things on the live page to schema fields                          */
/* -------------------------------------------------------------------------- */

type FreeTarget =
  | {
      kind: "free-text";
      scope: Scope;
      /** The original words, as written in the code or the sections. */
      key: string;
      /** What the page shows now. */
      current: string;
      count: number;
    }
  | {
      kind: "free-image";
      scope: Scope;
      /** The original photo address. */
      key: string;
      current: string;
      count: number;
    };

type CmsTarget =
  | { kind: "page" }
  | { kind: "section"; sectionId: string }
  | { kind: "field"; sectionId: string; fieldId: string }
  | { kind: "item"; sectionId: string; fieldId: string; index: number };

type EditTarget = CmsTarget | FreeTarget;

const isFree = (t: EditTarget): t is FreeTarget =>
  t.kind === "free-text" || t.kind === "free-image";

type Entry = {
  text: string;
  sectionId: string;
  fieldId: string;
  index?: number;
  subId?: string;
  image: boolean;
  isLines: boolean;
  /** What opens when this element is clicked. */
  open: CmsTarget;
};

type Hit = { el: Element; entry: Entry };

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

function imagePath(src: string): string {
  try {
    const u = new URL(src, "http://local");
    if (u.pathname === "/_next/image") {
      return imagePath(u.searchParams.get("url") ?? "");
    }
    return u.origin === "http://local" ? u.pathname : u.href;
  } catch {
    return src;
  }
}

function hasOwnText(el: Element) {
  return Array.from(el.childNodes).some(
    (n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0,
  );
}

function collectEntries(section: Section, values: Values): Entry[] {
  const out: Entry[] = [];
  const sectionId = section.id;

  function push(
    value: unknown,
    base: Pick<Entry, "fieldId" | "index" | "subId" | "open">,
    image: boolean,
  ) {
    if (typeof value === "string") {
      const text = norm(value);
      if (text) out.push({ ...base, sectionId, text, image, isLines: false });
    } else if (Array.isArray(value)) {
      value.forEach((line) => {
        if (typeof line !== "string") return;
        const text = norm(line);
        if (text)
          out.push({ ...base, sectionId, text, image: false, isLines: true });
      });
    }
  }

  for (const f of section.fields) {
    const v = values[f.id];
    if (f.type === "list") {
      const items = (Array.isArray(v) ? v : []) as ListItem[];
      items.forEach((item, index) => {
        for (const sf of f.fields) {
          const isImage = sf.type === "image";
          push(
            item[sf.id],
            {
              fieldId: f.id,
              index,
              subId: sf.id,
              // Photos open the whole list so photos can be added / removed,
              // except for posts, where a photo opens its own post.
              open:
                isImage && !ONE_EDIT_SECTIONS.has(sectionId)
                  ? { kind: "field", sectionId, fieldId: f.id }
                  : { kind: "item", sectionId, fieldId: f.id, index },
            },
            isImage,
          );
        }
      });
    } else {
      push(
        v,
        {
          fieldId: f.id,
          open: { kind: "field", sectionId, fieldId: f.id },
        },
        false,
      );
    }
  }
  return out;
}

function valueAt(vals: Values, e: Entry): unknown {
  const raw = vals[e.fieldId];
  if (e.index !== undefined) {
    const item = (Array.isArray(raw) ? raw : [])[e.index] as
      | ListItem
      | undefined;
    return item?.[e.subId ?? ""];
  }
  return raw;
}

function structureChanged(before: Values, after: Values) {
  return Object.keys(after).some((k) => {
    const a = after[k];
    const b = before[k];
    return Array.isArray(a) && Array.isArray(b) && a.length !== b.length;
  });
}

const FRAME_CSS = `
  [data-cms-hit]{outline:1px dashed rgba(37,99,235,.35);outline-offset:2px;cursor:pointer !important;transition:outline-color .12s, background-color .12s}
  [data-cms-hit]:hover{outline:2px solid #2563eb;outline-offset:3px;background-color:rgba(37,99,235,.10)}
  [data-cms-free]{outline:1px dashed rgba(234,88,12,.35);outline-offset:2px;cursor:pointer !important;transition:outline-color .12s, background-color .12s}
  [data-cms-free]:hover{outline:2px solid #ea580c;outline-offset:3px;background-color:rgba(234,88,12,.10)}
  [data-cms-post],[data-cms-blocks]{outline:2px dashed rgba(22,163,74,.55);outline-offset:4px;cursor:pointer !important;transition:outline-color .12s}
  [data-cms-post]:hover,[data-cms-blocks]:hover{outline:3px solid #16a34a;outline-offset:5px}
  [data-site-header]{cursor:default}
`;

/* -------------------------------------------------------------------------- */
/*  "Edit anything": words and photos that are not in a ready-made section     */
/* -------------------------------------------------------------------------- */

const TEXT_SKIP = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEXTAREA",
  "HTML",
  "HEAD",
  "TITLE",
]);

/** A program's name, short text and photo are edited in Programs, not here. */
const PROGRAM_PAGE = /^\/academics\/[^/]+\/[^/]+/;
type Locked = { texts: Set<string>; images: Set<string> };
const NO_LOCK: Locked = { texts: new Set(), images: new Set() };

function isProgramPart(el: Element, locked: Locked): boolean {
  const a = el.closest("a[href]") as HTMLAnchorElement | null;
  if (a) {
    try {
      if (PROGRAM_PAGE.test(new URL(a.href, el.ownerDocument.baseURI).pathname))
        return true;
    } catch {
      /* ignore */
    }
  }
  if (el.tagName === "IMG") {
    return locked.images.has(
      imagePath(
        el.getAttribute("data-cms-orig-src") ?? el.getAttribute("src") ?? "",
      ),
    );
  }
  const own = norm(
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent ?? "")
      .join(" "),
  );
  return own.length > 0 && locked.texts.has(own);
}

/** The words a text node had before the editor changed them. */
const ORIG_TEXT = new WeakMap<Node, string>();

function frameTextNodes(doc: Document): Text[] {
  const out: Text[] = [];
  const walker = doc.createTreeWalker(doc.body, 4 /* SHOW_TEXT */);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const p = n.parentElement;
    if (!p || TEXT_SKIP.has(p.tagName)) continue;
    out.push(n as Text);
  }
  return out;
}

/** Shows the changed words and photos in the preview, and puts back the originals. */
function applyOverridesToFrame(doc: Document, ov: OvState) {
  if (!doc.body) return;
  const texts = { ...ov.site.texts, ...ov.page.texts };
  const images = { ...ov.site.images, ...ov.page.images };

  for (const node of frameTextNodes(doc)) {
    const original = ORIG_TEXT.get(node) ?? node.nodeValue ?? "";
    const key = norm(original);
    const rep = key ? texts[key] : undefined;
    if (rep !== undefined && rep !== key) {
      if (!ORIG_TEXT.has(node)) ORIG_TEXT.set(node, original);
      const lead = /^\s*/.exec(original)?.[0] ?? "";
      const trail = /\s*$/.exec(original)?.[0] ?? "";
      node.nodeValue = lead + rep + trail;
    } else if (ORIG_TEXT.has(node)) {
      node.nodeValue = ORIG_TEXT.get(node) ?? original;
      ORIG_TEXT.delete(node);
    }
  }

  doc.querySelectorAll("img").forEach((img) => {
    if (!img.hasAttribute("data-cms-orig-src")) {
      img.setAttribute("data-cms-orig-src", img.getAttribute("src") ?? "");
      img.setAttribute(
        "data-cms-orig-srcset",
        img.getAttribute("srcset") ?? "",
      );
    }
    const rawSrc = img.getAttribute("data-cms-orig-src") ?? "";
    const rep = images[imagePath(rawSrc)];
    if (rep) {
      if (img.getAttribute("src") !== rep) {
        img.removeAttribute("srcset");
        img.setAttribute("src", rep);
      }
    } else if (img.getAttribute("src") !== rawSrc) {
      img.setAttribute("src", rawSrc);
      const set = img.getAttribute("data-cms-orig-srcset");
      if (set) img.setAttribute("srcset", set);
    }
  });
}

/** The footer is the same on every page; the rest belongs to this page only. */
function scopeOf(el: Element): Scope | null {
  // The menu bar is edited in Menu, not here
  if (el.closest("[data-site-header]")) return null;
  if (el.closest("footer")) return "site";
  if (el.closest("main")) return "page";
  return null;
}

function textNodeAt(
  doc: Document,
  x: number,
  y: number,
  el: Element,
): Text | null {
  const d = doc as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (
      x: number,
      y: number,
    ) => { offsetNode: Node } | null;
  };
  let node: Node | null = null;
  try {
    node =
      d.caretRangeFromPoint?.(x, y)?.startContainer ??
      d.caretPositionFromPoint?.(x, y)?.offsetNode ??
      null;
  } catch {
    node = null;
  }
  if (
    node &&
    node.nodeType === 3 &&
    el.contains(node) &&
    norm(node.nodeValue ?? "")
  ) {
    return node as Text;
  }
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3 && norm(n.textContent ?? "")) return n as Text;
  }
  return null;
}

/** What to edit when someone clicks a word or photo that is not in a ready-made section. */
function freeTargetFor(
  doc: Document,
  el: Element,
  x: number,
  y: number,
  ov: OvState,
): FreeTarget | null {
  const scope = scopeOf(el);
  if (!scope) return null;

  if (el.tagName === "IMG") {
    const raw =
      el.getAttribute("data-cms-orig-src") ?? el.getAttribute("src") ?? "";
    const key = imagePath(raw);
    if (!key) return null;
    const current = ov.page.images[key] ?? ov.site.images[key] ?? key;
    const count = Array.from(doc.querySelectorAll("img")).filter(
      (i) =>
        imagePath(
          i.getAttribute("data-cms-orig-src") ?? i.getAttribute("src") ?? "",
        ) === key,
    ).length;
    return { kind: "free-image", scope, key, current, count };
  }

  const node = textNodeAt(doc, x, y, el);
  if (!node) return null;
  const original = ORIG_TEXT.get(node) ?? node.nodeValue ?? "";
  const key = norm(original);
  if (!key) return null;
  const current = ov.page.texts[key] ?? ov.site.texts[key] ?? key;
  const count = frameTextNodes(doc).filter(
    (n) => norm(ORIG_TEXT.get(n) ?? n.nodeValue ?? "") === key,
  ).length;
  return { kind: "free-text", scope, key, current, count };
}

/* -------------------------------------------------------------------------- */
/*  Main component                                                             */
/* -------------------------------------------------------------------------- */

type Toast = {
  tone: "success" | "info" | "error";
  text: string;
  href?: string;
  label?: string;
};

const STEPS = [
  { title: "Pick a page", text: "Choose Home, About, Admission and so on." },
  {
    title: "Click what you want to change",
    text: "Click any highlighted text or photo on the page.",
  },
  {
    title: "Change it and save",
    text: "A window opens. Change it, then press Save.",
  },
];

const LEGEND = [
  { swatch: "border-blue-600 bg-blue-600/15", label: "Ready-made section" },
  {
    swatch: "border-orange-600 bg-orange-600/15",
    label: "Other text or photo",
  },
  { swatch: "border-green-600 bg-green-600/15", label: "Whole post or group" },
];

export function SiteContentManager() {
  const [navKey, setNavKey] = useState<NavKey>(NAV[0].key);
  const [route, setRoute] = useState<string>(NAV[0].path);
  const navItem = NAV.find((n) => n.key === navKey)!;
  const viewOnly = isViewOnly(pathOf(route));

  const [data, setData] = useState<Data>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [confirmResetPage, setConfirmResetPage] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [media, setMedia] = useState<MediaPick[]>([]);

  const [editorMode, setEditorMode] = useState<"content" | "design">("content");
  const [designDirty, setDesignDirty] = useState(false);
  const [pendingDesignNav, setPendingDesignNav] = useState<string | null>(null);
  const [confirmLeaveDesign, setConfirmLeaveDesign] = useState(false);
  const [pendingEditSection, setPendingEditSection] = useState<string | null>(null);

  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">(
    "desktop",
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [frameDoc, setFrameDoc] = useState<Document | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapWidth, setWrapWidth] = useState(0);

  const [target, setTarget] = useState<EditTarget | null>(null);
  const [postTarget, setPostTarget] = useState<{
    kind: "event" | "news" | "research";
    slug: string;
  } | null>(null);
  const [blocksTarget, setBlocksTarget] = useState<{
    key: string;
    start: number;
    end: number;
  } | null>(null);
  const [freeValue, setFreeValue] = useState("");
  const snapshotRef = useRef<Data>({});

  const [locked, setLocked] = useState<Locked>(NO_LOCK);
  const [ov, setOv] = useState<OvState>(NO_OV);
  const ovRef = useRef(ov);
  ovRef.current = ov;

  const dataRef = useRef(data);
  dataRef.current = data;
  const hitsRef = useRef<Hit[]>([]);

  /* ---- which sections are on the page being previewed ---- */

  const [detected, setDetected] = useState<string[] | null>(null);
  const [blocked, setBlocked] = useState(false);

  const sectionsOnRoute = useMemo(() => {
    const here = pathOf(route);
    const pinned = SITE_SECTIONS.filter((s) => sectionRoute(s) === here);
    if (pinned.length > 0) return pinned;
    // Schools and programs are view only, so no section is picked up there
    if (isViewOnly(here)) return [];
    return SITE_SECTIONS.filter((s) => detected?.includes(s.id));
  }, [detected, route]);
  const sectionsOfNav = useMemo(
    () => SITE_SECTIONS.filter((s) => navKeyFor(s.page) === navKey),
    [navKey],
  );

  // Sections for the Design Builder. Unlike `sectionsOnRoute`, this comes
  // from each section's own public path, so it stays correct when the page
  // is changed while the (unmounted) words-and-photos preview cannot detect.
  const designSections = useMemo(() => {
    const here = pathOf(route);
    const byPath = SITE_SECTIONS.filter((s) => pathOf(s.path) === here);
    return byPath.length > 0 ? byPath : sectionsOnRoute;
  }, [route, sectionsOnRoute]);

  const subPages = useMemo(() => {
    const list: { label: string; path: string }[] = [
      { label: "Main page", path: navItem.path },
    ];
    const add = (label: string, path: string) => {
      const p = pathOf(path);
      if (!list.some((x) => x.path === p)) list.push({ label, path: p });
    };
    (SUBPAGES[navKey] ?? []).forEach((s) => add(s.label, s.path));
    const group = siteSections.find((g) => g.slug === SITE_GROUP[navKey]);
    group?.pages.forEach((p) => add(p.title, `/${group.slug}/${p.slug}`));
    sectionsOfNav.forEach((s) => {
      if (SECTION_ROUTES[s.id]) add(s.title, SECTION_ROUTES[s.id]);
    });
    const here = pathOf(route);
    if (navKeyForPath(here) === navKey && !list.some((x) => x.path === here)) {
      const last = here.split("/").filter(Boolean).pop() ?? here;
      const label = last.replace(/-/g, " ");
      list.push({
        label: label.charAt(0).toUpperCase() + label.slice(1),
        path: here,
      });
    }
    return list;
  }, [navKey, navItem.path, sectionsOfNav, route]);

  const anyCustomized = sectionsOnRoute.some((s) => data[s.id]?.customized);
  const pageChanged =
    !viewOnly &&
    Object.keys(ov.page.texts).length + Object.keys(ov.page.images).length > 0;

  /* ---- messages ---- */

  function notify(t: Toast) {
    setToast(t);
  }
  const notifyRef = useRef(notify);
  notifyRef.current = notify;

  useEffect(() => {
    if (!toast) return;
    const ms = toast.href || toast.tone === "error" ? 9000 : 4500;
    const id = setTimeout(() => setToast(null), ms);
    return () => clearTimeout(id);
  }, [toast]);

  /* ---- first-time welcome guide ---- */

  useEffect(() => {
    try {
      if (!window.localStorage.getItem("nu-website-editor-guide-seen"))
        setGuideOpen(true);
    } catch {
      // storage unavailable: simply don't auto-open
    }
  }, []);

  function closeGuide(remember: boolean) {
    if (remember) {
      try {
        window.localStorage.setItem("nu-website-editor-guide-seen", "1");
      } catch {
        // ignore: the guide will simply show again next visit
      }
    }
    setGuideOpen(false);
  }

  /* ---- navigation ---- */

  function applyGoTo(path: string) {
    const p = pathOf(path);
    setRoute(p);
    const k = navKeyForPath(p);
    if (k) setNavKey(k);
    setToast(null);
  }

  function goTo(path: string) {
    const p = pathOf(path);
    if (
      editorMode === "design" &&
      designDirty &&
      p !== pathOf(route)
    ) {
      setPendingDesignNav(path);
      return;
    }
    applyGoTo(path);
  }

  function requestEditorMode(mode: "content" | "design") {
    if (mode === editorMode) return;
    if (editorMode === "design" && designDirty && mode === "content") {
      setConfirmLeaveDesign(true);
      return;
    }
    setEditorMode(mode);
    setDesignDirty(false);
  }

  /** "Edit content" from inside the Design Builder: back to Words & photos. */
  function editSectionFromDesign(id: string) {
    if (editorMode === "design" && designDirty) {
      setPendingEditSection(id);
      setConfirmLeaveDesign(true);
      return;
    }
    setEditorMode("content");
    setDesignDirty(false);
    openModal({ kind: "section", sectionId: id });
  }

  function pickNav(key: NavKey) {
    goTo(NAV.find((n) => n.key === key)!.path);
  }

  /* ---- how wide the preview area is ---- */

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWrapWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* ---- load every section ---- */

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchAllSections()
      .then((all) => {
        if (!cancelled) setData(all);
      })
      .catch((e) => {
        if (!cancelled)
          notifyRef.current({
            tone: "error",
            text:
              e instanceof Error ? e.message : "Could not load the sections.",
          });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- words and photos changed on this page ---- */

  useEffect(() => {
    let cancelled = false;
    setOv(NO_OV);
    adminFetch(
      `/api/admin/page-overrides?path=${encodeURIComponent(pathOf(route))}`,
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        setOv({ page: json.page ?? EMPTY_OV, site: json.site ?? EMPTY_OV });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [route, reloadKey]);

  /* ---- program names and photos are edited in Programs, so they stay locked ---- */

  const onAcademicsMain = pathOf(route) === "/academics";
  useEffect(() => {
    if (!onAcademicsMain) {
      setLocked(NO_LOCK);
      return;
    }
    let cancelled = false;
    adminFetch("/api/admin/programs")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.programs) return;
        const texts = new Set<string>();
        const images = new Set<string>();
        for (const list of Object.values(
          json.programs as Record<
            string,
            { title?: string; text?: string; image?: string }[]
          >,
        )) {
          for (const p of list) {
            if (p.title) texts.add(norm(p.title));
            if (p.text) texts.add(norm(p.text));
            if (p.image) images.add(imagePath(p.image));
          }
        }
        setLocked({ texts, images });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [onAcademicsMain]);

  /* ---- media library ---- */

  useEffect(() => {
    adminFetch("/api/media?limit=60")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json?.items) return;
        setMedia(
          (json.items as MediaPick[]).filter((m) =>
            m.mime_type?.startsWith("image/"),
          ),
        );
      })
      .catch(() => undefined);
  }, []);

  /* ---- edits ---- */

  function setField(sectionId: string, id: string, value: unknown) {
    setData((d) => {
      const cur = d[sectionId] ?? { values: {}, customized: false };
      return {
        ...d,
        [sectionId]: { ...cur, values: { ...cur.values, [id]: value } },
      };
    });
  }

  function openModal(t: EditTarget) {
    snapshotRef.current = dataRef.current;
    setError("");
    if (isFree(t)) setFreeValue(t.current);
    setTarget(t);
  }

  /* ---- live preview wiring ---- */

  const openRef = useRef(openModal);
  openRef.current = openModal;
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  const routeRef = useRef(route);
  routeRef.current = route;

  // Forget the old page whenever the frame reloads.
  useEffect(() => {
    setFrameDoc(null);
    setDetected(null);
  }, [route, reloadKey]);

  // Find out which editable sections are on the page that is showing.
  useEffect(() => {
    if (!frameDoc || loading) return;
    setDetected(detectSections(frameDoc, dataRef.current));
  }, [frameDoc, loading]);

  // Show the changed words and photos in the preview.
  useEffect(() => {
    if (frameDoc) applyOverridesToFrame(frameDoc, ov);
  }, [frameDoc, ov]);

  // Style + click handling inside the frame.
  useEffect(() => {
    if (!frameDoc) return;
    const doc = frameDoc;

    const style = doc.createElement("style");
    style.setAttribute("data-cms-style", "1");
    style.textContent = FRAME_CSS;
    doc.head.appendChild(style);

    function onClick(e: MouseEvent) {
      // Nothing inside the preview should navigate or submit on its own.
      e.preventDefault();
      e.stopPropagation();
      const t = e.target as Element | null;

      // 0. A whole post (event or news): one click opens the post's own form.
      const postEl = t?.closest?.("[data-cms-post]");
      if (postEl && !(e.ctrlKey || e.metaKey)) {
        const [kind, ...rest] = (
          postEl.getAttribute("data-cms-post") ?? ""
        ).split(":");
        const slug = rest.join(":");
        if (
          (kind === "event" || kind === "news" || kind === "research") &&
          slug
        ) {
          setPostTarget({ kind, slug });
          return;
        }
      }

      // 0b. A group of page sections (text + photos): one click opens them together.
      const blocksEl = t?.closest?.("[data-cms-blocks]");
      if (blocksEl && !(e.ctrlKey || e.metaKey)) {
        const m = /^(.+):(\d+)-(\d+)$/.exec(
          blocksEl.getAttribute("data-cms-blocks") ?? "",
        );
        if (m) {
          setBlocksTarget({
            key: m[1],
            start: Number(m[2]),
            end: Number(m[3]),
          });
          return;
        }
      }

      // The menu bar is the same on every page, so it is edited in Menu.
      const inMenuBar = Boolean(t?.closest?.("[data-site-header]"));
      if (inMenuBar) {
        notifyRef.current({
          tone: "info",
          text: "The menu bar is edited in Menu, not on the page.",
          href: "/admin/menu",
          label: "Open Menu",
        });
      } else {
        // 1. Editable thing under the cursor (works even through overlays).
        for (const el of doc.elementsFromPoint(e.clientX, e.clientY)) {
          if (el.tagName === "HTML" || el.tagName === "BODY") continue;
          const idx = el.getAttribute("data-cms-hit");
          if (idx !== null) {
            const hit = hitsRef.current[Number(idx)];
            if (hit) {
              openRef.current(hit.entry.open);
              return;
            }
          }
          // Any other word or photo: "edit anything"
          if (
            el.hasAttribute("data-cms-free") &&
            !isViewOnly(pathOf(routeRef.current))
          ) {
            if (e.ctrlKey || e.metaKey) break; // Ctrl + click follows a link
            const free = freeTargetFor(
              doc,
              el,
              e.clientX,
              e.clientY,
              ovRef.current,
            );
            if (free) {
              openRef.current(free);
              return;
            }
          }
          if (hasOwnText(el)) break;
        }
      }

      // 2. Internal link → show that page in the preview.
      const a = t?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (a) {
        try {
          const u = new URL(a.href, doc.baseURI);
          const internal =
            u.origin === doc.location.origin &&
            !u.pathname.startsWith("/admin") &&
            !u.pathname.startsWith("/api");
          if (internal) {
            if (pathOf(u.pathname) !== pathOf(routeRef.current))
              goToRef.current(u.pathname);
            return;
          }
        } catch {
          /* ignore */
        }
      }

      // 3. Something that cannot be changed here.
      if (!inMenuBar && t && (t.tagName === "IMG" || hasOwnText(t))) {
        const here = pathOf(routeRef.current);
        notifyRef.current(
          isViewOnly(here) || here === "/academics"
            ? {
                tone: "info",
                text: isViewOnly(here)
                  ? "This page is view only. Schools and programs are edited in Programs."
                  : "Programs are edited in Programs, not here.",
                href: "/admin/programs",
                label: "Open Programs",
              }
            : { tone: "info", text: "This part can’t be edited here." },
        );
      }
    }

    doc.addEventListener("click", onClick, true);
    return () => {
      doc.removeEventListener("click", onClick, true);
      style.remove();
    };
  }, [frameDoc]);

  // Mark everything on the live page that is in a ready-made section.
  useEffect(() => {
    if (!frameDoc || loading || target || detected === null) return;

    frameDoc
      .querySelectorAll("[data-cms-hit]")
      .forEach((el) => el.removeAttribute("data-cms-hit"));
    hitsRef.current = [];

    const entries = sectionsOnRoute.flatMap((s) =>
      data[s.id] ? collectEntries(s, data[s.id].values) : [],
    );
    if (entries.length === 0) return;

    const textEntries = entries.filter((e) => !e.image && e.text.length > 1);
    const imageEntries = entries.filter((e) => e.image);
    const skip = new Set([
      "SCRIPT",
      "STYLE",
      "NOSCRIPT",
      "HTML",
      "HEAD",
      "BODY",
    ]);
    const win = frameDoc.defaultView;

    frameDoc.body.querySelectorAll("*").forEach((el) => {
      if (skip.has(el.tagName)) return;
      if (el.closest("[data-site-header]")) return; // the menu bar is edited in Menu
      let entry: Entry | undefined;

      if (el.tagName === "IMG") {
        const path = imagePath(
          el.getAttribute("data-cms-orig-src") ?? el.getAttribute("src") ?? "",
        );
        entry = imageEntries.find((e) => imagePath(e.text) === path);
      } else {
        const raw =
          el.children.length === 0
            ? (el.textContent ?? "")
            : Array.from(el.childNodes)
                .filter((n) => n.nodeType === 3)
                .map((n) => n.textContent ?? "")
                .join(" ");
        const t = norm(raw);
        if (t.length >= 2) {
          entry =
            textEntries.find((e) => e.text === t) ??
            (t.length >= 12
              ? textEntries.find(
                  (e) => e.text.length > t.length && e.text.includes(t),
                )
              : undefined);
        }

        // Photos used as CSS backgrounds (hero banners, slider slides).
        if (!entry && imageEntries.length > 0 && win) {
          const bg = win.getComputedStyle(el).backgroundImage;
          const m =
            bg && bg !== "none" ? /url\(["']?(.*?)["']?\)/.exec(bg) : null;
          if (m) {
            const path = imagePath(m[1]);
            entry = imageEntries.find((e) => imagePath(e.text) === path);
          }
        }
      }

      if (!entry) return;
      el.setAttribute("data-cms-hit", String(hitsRef.current.length));
      hitsRef.current.push({ el, entry });
    });
  }, [frameDoc, data, sectionsOnRoute, loading, target, detected]);

  // Mark every other word and photo too, so everything can be edited.
  useEffect(() => {
    if (!frameDoc || target) return;
    frameDoc
      .querySelectorAll("[data-cms-free]")
      .forEach((el) => el.removeAttribute("data-cms-free"));
    if (loading || detected === null || viewOnly) return;

    const skip = new Set([
      "SCRIPT",
      "STYLE",
      "NOSCRIPT",
      "HTML",
      "HEAD",
      "BODY",
    ]);
    frameDoc.body.querySelectorAll("*").forEach((el) => {
      if (skip.has(el.tagName) || el.hasAttribute("data-cms-hit")) return;
      if (el.closest("[data-cms-post], [data-cms-blocks]")) return;
      if (!scopeOf(el)) return; // the menu bar and anything outside the page
      if (onAcademicsMain && isProgramPart(el, locked)) return;
      if (el.tagName === "IMG" || hasOwnText(el)) {
        el.setAttribute("data-cms-free", "");
      }
    });
  }, [
    frameDoc,
    data,
    sectionsOnRoute,
    loading,
    target,
    detected,
    ov,
    viewOnly,
    onAcademicsMain,
    locked,
  ]);

  /* ---- save / cancel / reset ---- */

  async function saveSection(id: string): Promise<Values> {
    const res = await adminFetch(`/api/admin/site-content?id=${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ values: dataRef.current[id]?.values ?? {} }),
    });
    const json = await res.json();
    if (!res.ok)
      throw new Error(json.error || "Could not save. Please try again.");
    const saved = json.values as Values;
    setData((d) => ({ ...d, [id]: { values: saved, customized: true } }));
    return saved;
  }

  // Show the saved words / photos in the preview straight away.
  function patchPreview(savedMap: Record<string, Values>, t: CmsTarget) {
    for (const { el, entry } of hitsRef.current) {
      const saved = savedMap[entry.sectionId];
      if (!saved || entry.isLines) continue;
      if (t.kind === "field" && entry.fieldId !== t.fieldId) continue;
      if (
        t.kind === "item" &&
        !(entry.fieldId === t.fieldId && entry.index === t.index)
      )
        continue;

      const v = valueAt(saved, entry);
      if (typeof v !== "string" || !v.trim()) continue;

      if (entry.image) {
        if (el.tagName === "IMG") {
          el.setAttribute("src", v);
          el.removeAttribute("srcset");
        } else {
          (el as HTMLElement).style.backgroundImage = `url("${v}")`;
        }
      } else if (el.children.length === 0) {
        el.textContent = v;
      }
    }
  }

  /** Save a word or photo that is not in a ready-made section. */
  async function saveFree(useOriginal: boolean) {
    if (!target || !isFree(target)) return;
    const { scope, key } = target;
    const path = scope === "site" ? "*" : pathOf(route);
    const cur = ovRef.current[scope];
    const next: Ov = { texts: { ...cur.texts }, images: { ...cur.images } };
    const bag = target.kind === "free-text" ? next.texts : next.images;
    const value =
      target.kind === "free-text"
        ? freeValue.replace(/\s+/g, " ").trim()
        : freeValue.trim();

    if (useOriginal || !value || value === key) delete bag[key];
    else bag[key] = value;

    setSaving(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/page-overrides", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, texts: next.texts, images: next.images }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Could not save. Please try again.");
      const saved: Ov = { texts: json.texts ?? {}, images: json.images ?? {} };
      setOv((prev) => ({ ...prev, [scope]: saved }));
      notify({
        tone: "success",
        text:
          scope === "site"
            ? "Saved. This is on every page of the website."
            : useOriginal
              ? "Back to the original."
              : "Saved. The website shows your change within a minute.",
      });
      setTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function saveFromModal() {
    if (!target) return;
    if (isFree(target)) {
      await saveFree(false);
      return;
    }
    const ids =
      target.kind === "page"
        ? sectionsOnRoute
            .map((s) => s.id)
            .filter(
              (id) =>
                JSON.stringify(data[id]?.values) !==
                JSON.stringify(snapshotRef.current[id]?.values),
            )
        : [target.sectionId];

    if (ids.length === 0) {
      setTarget(null);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const savedMap: Record<string, Values> = {};
      let structural = false;
      for (const id of ids) {
        const saved = await saveSection(id);
        savedMap[id] = saved;
        if (structureChanged(snapshotRef.current[id]?.values ?? {}, saved))
          structural = true;
      }
      patchPreview(savedMap, target);
      notify({
        tone: "success",
        text: structural
          ? "Saved. Added or removed photos show after you press Refresh."
          : "Saved. The website shows your change within a minute.",
      });
      setTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  function cancelModal() {
    setData(snapshotRef.current);
    setTarget(null);
    setError("");
  }

  async function resetPage() {
    const ids = sectionsOnRoute
      .filter((s) => data[s.id]?.customized)
      .map((s) => s.id);
    if (ids.length === 0 && !pageChanged) return;
    setSaving(true);
    try {
      const next: Data = {};
      for (const id of ids) {
        const res = await adminFetch(`/api/admin/site-content?id=${id}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not reset.");
        next[id] = { values: json.values as Values, customized: false };
      }
      if (pageChanged) {
        const res = await adminFetch(
          `/api/admin/page-overrides?path=${encodeURIComponent(pathOf(route))}`,
          { method: "DELETE" },
        );
        if (!res.ok) throw new Error("Could not reset.");
        setOv((prev) => ({ ...prev, page: EMPTY_OV }));
      }
      setData((d) => ({ ...d, ...next }));
      setConfirmResetPage(false);
      notify({
        tone: "success",
        text: "Back to the original text and photos.",
      });
      setReloadKey((k) => k + 1);
    } catch (e) {
      notify({
        tone: "error",
        text: e instanceof Error ? e.message : "Could not reset.",
      });
    } finally {
      setSaving(false);
    }
  }

  /* ---- the edit window: unsaved changes, Escape, Ctrl + S ---- */

  const dirtyModal = target
    ? isFree(target)
      ? freeValue.trim() !== target.current.trim()
      : JSON.stringify(data) !== JSON.stringify(snapshotRef.current)
    : false;

  function requestClose() {
    if (dirtyModal) {
      setConfirmDiscard(true);
      return;
    }
    cancelModal();
  }

  const actionsRef = useRef({ close: requestClose, save: () => {} });
  actionsRef.current = {
    close: requestClose,
    save: () => {
      if (dirtyModal && !saving) void saveFromModal();
    },
  };

  useEffect(() => {
    if (!target) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        actionsRef.current.close();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        actionsRef.current.save();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target]);

  /* ---- render ---- */

  const pageTitle =
    subPages.find((p) => p.path === pathOf(route))?.label ?? navItem.label;

  // Draw the site at a real device width, then shrink it only to fit the
  // available space. (Mobile is constrained by max-width instead.)
  const frameScale =
    device !== "mobile" && wrapWidth > 0
      ? Math.min(
          1,
          wrapWidth / (device === "desktop" ? DESKTOP_WIDTH : TABLET_WIDTH),
        )
      : 1;

  const freeHasChange =
    target && isFree(target)
      ? (target.kind === "free-text"
          ? ov[target.scope].texts[target.key]
          : ov[target.scope].images[target.key]) !== undefined
      : false;

  const status = blocked
    ? { text: "Could not be shown", tone: "bg-red-50 text-red-700" }
    : viewOnly
      ? { text: "View only", tone: "bg-mist text-slate" }
      : loading || detected === null
        ? { text: "Loading…", tone: "bg-mist text-slate" }
        : anyCustomized || pageChanged
          ? { text: "You changed this page", tone: "bg-royal/10 text-royal" }
          : { text: "Original", tone: "bg-mist text-slate" };

  return (
    <div className="space-y-5">
      {/* ---------- Title, steps and page buttons ---------- */}
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website"
          title="Website Editor"
          text="Edit the content of your website, or customize how it looks. No coding needed."
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => requestEditorMode("content")}
            aria-pressed={editorMode === "content"}
            className={editorMode === "content" ? primaryBtnClass : secondaryBtnClass}
          >
            Edit Content
          </button>
          <button
            type="button"
            onClick={() => requestEditorMode("design")}
            aria-pressed={editorMode === "design"}
            className={editorMode === "design" ? primaryBtnClass : secondaryBtnClass}
          >
            Customize Design
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className={secondaryBtnClass}
            title="Show the welcome guide again"
          >
            ? Help &amp; Guide
          </button>
        </div>

        {guideOpen ? (
          <div className="mt-4 rounded-3xl border border-gold bg-gold/10 p-5">
            <h3 className="text-lg font-extrabold text-navy">
              Welcome to the NU Clark Website Editor!
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-slate">
              Manage and update your school&rsquo;s website easily. You can
              edit text, replace images, update sections, and preview your
              changes without coding.
            </p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-navy">
              <li>
                <strong>Select a page</strong> using the page buttons below.
              </li>
              <li>
                <strong>Choose what you want to edit</strong> — click
                highlighted text or photos in Edit Content, or click a section
                in Customize Design.
              </li>
              <li>
                <strong>Preview your changes</strong> on the page, and switch
                between Computer, Tablet and Mobile views.
              </li>
              <li>
                <strong>Save your draft</strong> — this does not change the
                live website yet.
              </li>
              <li>
                <strong>Publish when ready</strong> to make changes visible
                to everyone.
              </li>
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className={primaryBtnClass}
                onClick={() => closeGuide(true)}
              >
                Got it — don&rsquo;t show this again
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => closeGuide(false)}
              >
                Close for now
              </button>
            </div>
          </div>
        ) : null}

        {editorMode === "content" ? (
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="flex items-start gap-3 rounded-2xl border border-line bg-mist/60 p-4"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy text-sm font-extrabold text-gold">
                {i + 1}
              </span>
              <div>
                <p className="font-extrabold text-navy">{s.title}</p>
                <p className="mt-0.5 text-sm text-slate">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        ) : null}

        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-royal">
            Pages — choose a page to edit
          </p>
          <nav
            aria-label="Website pages"
            className="mt-2 flex flex-wrap items-center gap-2"
          >
            {NAV.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => pickNav(n.key)}
                aria-current={n.key === navKey ? "page" : undefined}
                className={
                  n.key === navKey ? primaryBtnClass : secondaryBtnClass
                }
              >
                {n.label}
              </button>
            ))}
            <span
              aria-hidden="true"
              className="mx-1 hidden h-7 w-px bg-line sm:block"
            />
            <Link href="/admin/menu" className={secondaryBtnClass}>
              ☰ Menu bar
            </Link>
          </nav>
        </div>

        {subPages.length > 1 ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-royal">
              {navItem.label} pages
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {subPages.map((p) => (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => goTo(p.path)}
                  aria-current={p.path === pathOf(route) ? "page" : undefined}
                  className={
                    p.path === pathOf(route)
                      ? primaryBtnClass
                      : secondaryBtnClass
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </AdminPanel>

      {/* ---------- Visual design builder ---------- */}
      {editorMode === "design" ? (
        <SiteDesignEditor
          route={route}
          pageTitle={pageTitle}
          sections={designSections}
          media={media}
          onEditSection={editSectionFromDesign}
          onDirtyChange={setDesignDirty}
          onNotify={notify}
        />
      ) : null}

      {/* ---------- The page ---------- */}
      {editorMode === "content" ? (
      <section className="rounded-3xl border border-line bg-white shadow-sm">
        <div className="sticky top-2 z-20 rounded-t-3xl border-b border-line bg-white/95 px-4 py-3 backdrop-blur sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <p className="min-w-0 truncate text-base font-extrabold text-navy">
                {navItem.label}
                <span className="px-1.5 font-semibold text-slate">›</span>
                {pageTitle}
              </p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}
              >
                {status.text}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex overflow-hidden rounded-full border border-line text-sm font-bold">
                {(["desktop", "tablet", "mobile"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDevice(d)}
                    aria-pressed={device === d}
                    className={`px-4 py-2.5 ${
                      device === d
                        ? "bg-navy text-white"
                        : "bg-white text-navy hover:bg-mist"
                    }`}
                  >
                    {d === "desktop"
                      ? "Computer"
                      : d === "tablet"
                        ? "Tablet"
                        : "Mobile"}{" "}
                    <span className="text-[11px] font-semibold opacity-70">
                      {d === "desktop"
                        ? DESKTOP_WIDTH
                        : d === "tablet"
                          ? TABLET_WIDTH
                          : MOBILE_WIDTH}
                      px
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => setReloadKey((k) => k + 1)}
              >
                ↻ Refresh
              </button>
              <a
                href={route}
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryBtnClass}
              >
                Open live page ↗
              </a>
              {anyCustomized || pageChanged ? (
                <button
                  type="button"
                  className={dangerBtnClass}
                  onClick={() => setConfirmResetPage(true)}
                  disabled={saving}
                >
                  Undo my changes
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate">
            {viewOnly ? (
              <span className="font-semibold text-navy">
                This page is for looking at. Click a link to open that page.
              </span>
            ) : (
              <>
                <span className="font-semibold text-navy">
                  Click a highlighted part:
                </span>
                {LEGEND.map((l) => (
                  <span
                    key={l.label}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span
                      className={`inline-block size-3 rounded border border-dashed ${l.swatch}`}
                    />
                    {l.label}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block size-3 rounded border border-dashed border-slate-400 bg-slate-400/20" />
                  Menu bar and programs: edited in{" "}
                  <Link
                    href="/admin/menu"
                    className="font-bold text-royal underline"
                  >
                    Menu
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/admin/programs"
                    className="font-bold text-royal underline"
                  >
                    Programs
                  </Link>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="space-y-3 p-3 sm:p-4">
          {sectionsOnRoute.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-royal">
                Parts of this page
              </span>
              {sectionsOnRoute.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    openModal({ kind: "section", sectionId: s.id })
                  }
                  disabled={loading}
                  title={s.help}
                  className="rounded-full border border-line bg-mist px-3 py-1 text-xs font-bold text-navy transition hover:border-gold hover:bg-gold/20 disabled:opacity-50"
                >
                  ✎ {s.title}
                </button>
              ))}
              {sectionsOnRoute.length > 1 ? (
                <button
                  type="button"
                  onClick={() => openModal({ kind: "page" })}
                  disabled={loading}
                  className="rounded-full px-3 py-1 text-xs font-bold text-royal underline-offset-4 hover:underline"
                >
                  Edit all together
                </button>
              ) : null}
            </div>
          ) : null}

          {onAcademicsMain && !blocked ? (
            <p className="rounded-2xl bg-mist px-4 py-3 text-sm text-slate">
              Program names, photos and details are edited in{" "}
              <Link
                href="/admin/programs"
                className="font-semibold text-royal underline"
              >
                Programs
              </Link>
              , so they can’t be clicked here.
            </p>
          ) : null}
          {viewOnly && !blocked ? (
            <p className="rounded-2xl bg-mist px-4 py-3 text-sm text-slate">
              Schools and programs are edited in{" "}
              <Link
                href="/admin/programs"
                className="font-semibold text-royal underline"
              >
                Programs
              </Link>
              . Only the main Academics page is edited here.
            </p>
          ) : null}
          {!blocked && navKey === "news" ? (
            <p className="rounded-2xl bg-mist px-4 py-3 text-sm text-slate">
              To write or change a news story, open{" "}
              <Link
                href="/admin/cms"
                className="font-semibold text-royal underline"
              >
                Stories
              </Link>
              .
            </p>
          ) : null}
          {blocked ? (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              The site’s security settings don’t allow it to be shown inside
              this editor. Ask the developer to allow the site to be framed by
              itself: set <code>X-Frame-Options</code> to{" "}
              <code>SAMEORIGIN</code> and <code>frame-ancestors</code> to{" "}
              <code>&apos;self&apos;</code>.
            </p>
          ) : null}

          {/* browser window */}
          <div className="overflow-hidden rounded-2xl border border-line bg-mist/50">
            <div className="flex items-center gap-3 border-b border-line bg-white px-3 py-2">
              <span aria-hidden="true" className="flex gap-1.5">
                <i className="size-2.5 rounded-full bg-red-300" />
                <i className="size-2.5 rounded-full bg-amber-300" />
                <i className="size-2.5 rounded-full bg-emerald-300" />
              </span>
              <span className="min-w-0 flex-1 truncate rounded-full bg-mist px-3 py-1 text-center text-xs text-slate">
                {route}
              </span>
            </div>

            <div className="p-2 sm:p-3">
              <div
                ref={wrapRef}
                style={{ height: "70vh" }}
                className={`relative mx-auto overflow-hidden rounded-xl transition-[max-width] duration-200 ${
                  device === "mobile"
                    ? "max-w-[390px]"
                    : device === "tablet"
                      ? "max-w-[768px]"
                      : "max-w-full"
                }`}
              >
                {!frameDoc && !blocked ? (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-white/80 text-sm font-semibold text-slate">
                    Loading the page…
                  </div>
                ) : null}
                <iframe
                  key={`${route}-${reloadKey}`}
                  ref={frameRef}
                  src={`${route}?nu-edit=1`}
                  title={`Live view of ${pageTitle}`}
                  style={{
                    width:
                      device === "desktop"
                        ? DESKTOP_WIDTH
                        : device === "tablet"
                          ? TABLET_WIDTH
                          : "100%",
                    height: `calc(70vh / ${frameScale})`,
                    transform: `scale(${frameScale})`,
                    transformOrigin: "top left",
                  }}
                  className="max-w-none rounded-xl border border-line bg-white"
                  onLoad={() => {
                    let doc: Document | null = null;
                    try {
                      doc = frameRef.current?.contentDocument ?? null;
                    } catch {
                      doc = null;
                    }
                    setFrameDoc(doc);
                    setBlocked(!doc);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      ) : null}

      {/* ---------- Message ---------- */}
      {toast ? (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-[110] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-2xl ${
            toast.tone === "error" ? "bg-red-700" : "bg-navy"
          }`}
        >
          <span>
            {toast.tone === "success" ? "✓ " : ""}
            {toast.text}
          </span>
          {toast.href ? (
            <Link
              href={toast.href}
              className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-navy"
            >
              {toast.label}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Close"
            className="shrink-0 text-white/70 hover:text-white"
          >
            ✕
          </button>
        </div>
      ) : null}

      {/* ---------- The edit window ---------- */}
      {target ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit website"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) requestClose();
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-royal">
                  {isFree(target)
                    ? target.scope === "site"
                      ? "Footer · every page"
                      : "This page"
                    : "Section"}
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-navy">
                  {modalTitle(target, sectionsOnRoute, pageTitle)}
                </p>
                <p className="mt-0.5 text-sm text-slate">
                  {isFree(target)
                    ? "Change it, then press Save. The website shows your change on this page."
                    : "Change the words or photos, then press Save. Leave a box empty to keep the original text."}
                </p>
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Close"
                className={secondaryBtnClass}
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {error ? <AdminAlert>{error}</AdminAlert> : null}
              {isFree(target) ? (
                <FreeBody
                  target={target}
                  value={freeValue}
                  onChange={setFreeValue}
                  media={media}
                />
              ) : (
                <ModalBody
                  sections={sectionsOnRoute}
                  target={target}
                  data={data}
                  setField={setField}
                  media={media}
                  onManageList={(sectionId, fieldId) =>
                    setTarget({ kind: "field", sectionId, fieldId })
                  }
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-4">
              {isFree(target) && freeHasChange ? (
                <button
                  type="button"
                  className={dangerBtnClass}
                  onClick={() => saveFree(true)}
                  disabled={saving}
                >
                  {target.kind === "free-text"
                    ? "Use original text"
                    : "Use original photo"}
                </button>
              ) : null}
              <p className="min-w-0 flex-1 text-sm" aria-live="polite">
                {saving ? (
                  <span className="text-slate">Saving…</span>
                ) : dirtyModal ? (
                  <span className="font-semibold text-navy">
                    You have changes that are not saved.
                  </span>
                ) : (
                  <span className="text-slate">
                    Change something to save it.
                  </span>
                )}
              </p>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={requestClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className={primaryBtnClass}
                onClick={saveFromModal}
                disabled={saving || !dirtyModal}
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {postTarget ? (
        <PostEditModal
          kind={postTarget.kind}
          slug={postTarget.slug}
          media={media}
          onClose={() => setPostTarget(null)}
          onSaved={() => {
            setPostTarget(null);
            notify({
              tone: "success",
              text: "Saved. The post is updated on the website.",
            });
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}

      {blocksTarget ? (
        <BlocksEditModal
          contentKey={blocksTarget.key}
          start={blocksTarget.start}
          end={blocksTarget.end}
          media={media}
          onClose={() => setBlocksTarget(null)}
          onSaved={() => {
            setBlocksTarget(null);
            notify({
              tone: "success",
              text: "Saved. The section is updated on the website.",
            });
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={confirmResetPage}
        title="Confirm Reset"
        itemName={pageTitle}
        message="Go back to the original text and photos for this page? Your changes on this page will be removed. This action cannot be undone."
        confirmLabel="Undo my changes"
        cancelLabel="Cancel"
        busy={saving}
        onCancel={() => { if (!saving) setConfirmResetPage(false); }}
        onConfirm={() => { void resetPage(); }}
      />

      <ConfirmDialog
        open={confirmDiscard}
        title="Unsaved Changes"
        message="You have changes that are not saved yet. Close without saving?"
        confirmLabel="Close without saving"
        cancelLabel="Keep editing"
        tone="default"
        busy={saving}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          cancelModal();
        }}
      />

      <ConfirmDialog
        open={pendingDesignNav !== null}
        title="Unsaved Design Changes"
        itemName={pageTitle}
        message="You have design changes that are not saved yet. Switch to the other page without saving them? (Designs you already saved as a draft are kept.)"
        confirmLabel="Switch page without saving"
        cancelLabel="Keep editing"
        tone="default"
        onCancel={() => setPendingDesignNav(null)}
        onConfirm={() => {
          const next = pendingDesignNav;
          setPendingDesignNav(null);
          setDesignDirty(false);
          if (next) applyGoTo(next);
        }}
      />

      <ConfirmDialog
        open={confirmLeaveDesign}
        title="Unsaved Design Changes"
        itemName={pageTitle}
        message="You have design changes that are not saved yet. Leave the Design Builder without saving them? (Designs you already saved as a draft are kept.)"
        confirmLabel={
          pendingEditSection ? "Switch to edit words & photos" : "Leave without saving"
        }
        cancelLabel="Keep editing"
        tone="default"
        onCancel={() => {
          setConfirmLeaveDesign(false);
          setPendingEditSection(null);
        }}
        onConfirm={() => {
          const sectionId = pendingEditSection;
          setConfirmLeaveDesign(false);
          setPendingEditSection(null);
          setEditorMode("content");
          setDesignDirty(false);
          if (sectionId) openModal({ kind: "section", sectionId });
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal content                                                              */
/* -------------------------------------------------------------------------- */

function modalTitle(t: EditTarget, sections: Section[], pageTitle: string) {
  if (t.kind === "free-text") return "Edit this text";
  if (t.kind === "free-image") return "Change this photo";
  if (t.kind === "page") return `All section text on ${pageTitle}`;
  const s = sections.find((x) => x.id === t.sectionId);
  if (t.kind === "section") return s?.title ?? "Edit section";
  const f = s?.fields.find((x) => x.id === t.fieldId);
  if (!f) return "Edit text";
  if (t.kind === "item" && f.type === "list")
    return `${f.itemLabel} ${t.index + 1}`;
  return f.label;
}

function FreeBody({
  target,
  value,
  onChange,
  media,
}: {
  target: FreeTarget;
  value: string;
  onChange: (value: string) => void;
  media: MediaPick[];
}) {
  return (
    <div className="space-y-3">
      {target.kind === "free-text" ? (
        <label className={labelClass}>
          Text
          <textarea
            className={`${fieldClass} mt-1 min-h-28`}
            value={value}
            maxLength={2000}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      ) : (
        <SubFieldEditor
          field={{ id: "photo", label: "Photo", type: "image" }}
          value={value}
          onChange={(v) => onChange(typeof v === "string" ? v : "")}
          media={media}
        />
      )}

      {target.key !== value && target.kind === "free-text" ? (
        <p className="text-xs text-slate">Original: “{target.key}”</p>
      ) : null}
      {target.count > 1 ? (
        <p className="rounded-xl bg-gold/15 px-3 py-2 text-sm text-navy">
          This {target.kind === "free-text" ? "text" : "photo"} appears{" "}
          {target.count} times on this page. All of them will change.
        </p>
      ) : null}
      {target.scope === "site" ? (
        <p className="rounded-xl bg-mist px-3 py-2 text-sm text-navy">
          This is part of the header or footer, so it changes on every page of
          the website.
        </p>
      ) : null}
    </div>
  );
}

function ModalBody({
  sections,
  target,
  data,
  setField,
  media,
  onManageList,
}: {
  sections: Section[];
  target: CmsTarget;
  data: Data;
  setField: (sectionId: string, id: string, value: unknown) => void;
  media: MediaPick[];
  onManageList: (sectionId: string, fieldId: string) => void;
}) {
  if (target.kind === "page" || target.kind === "section") {
    const list =
      target.kind === "page"
        ? sections
        : sections.filter((s) => s.id === target.sectionId);
    return (
      <>
        {list.map((s) => (
          <div key={s.id} className="space-y-6">
            {target.kind === "page" && list.length > 1 ? (
              <p className="border-b border-line pb-2 text-sm font-extrabold text-navy">
                {s.title}
              </p>
            ) : null}
            {s.fields.map((f) => (
              <FieldEditor
                key={f.id}
                field={f}
                value={data[s.id]?.values[f.id]}
                onChange={(v) => setField(s.id, f.id, v)}
                media={media}
              />
            ))}
          </div>
        ))}
      </>
    );
  }

  const section = sections.find((s) => s.id === target.sectionId);
  const field = section?.fields.find((f) => f.id === target.fieldId);
  if (!section || !field)
    return (
      <p className="text-sm text-slate">This text can’t be edited here.</p>
    );

  const values = data[section.id]?.values ?? {};

  if (target.kind === "item" && field.type === "list") {
    const items = (
      Array.isArray(values[field.id]) ? values[field.id] : []
    ) as ListItem[];
    const item = items[target.index];
    if (!item)
      return <p className="text-sm text-slate">This item no longer exists.</p>;
    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {field.fields.map((sf) => (
            <SubFieldEditor
              key={sf.id}
              field={sf}
              value={item[sf.id]}
              onChange={(v) =>
                setField(
                  section.id,
                  field.id,
                  items.map((it, i) =>
                    i === target.index ? { ...it, [sf.id]: v } : it,
                  ),
                )
              }
              media={media}
            />
          ))}
        </div>
        <button
          type="button"
          className={secondaryBtnClass}
          onClick={() => onManageList(section.id, field.id)}
        >
          See the whole list (add, remove, reorder)
        </button>
      </div>
    );
  }

  return (
    <FieldEditor
      field={field}
      value={values[field.id]}
      onChange={(v) => setField(section.id, field.id, v)}
      media={media}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Field editors                                                              */
/* -------------------------------------------------------------------------- */

function FieldEditor({
  field,
  value,
  onChange,
  media,
}: {
  field: SiteField;
  value: unknown;
  onChange: (value: unknown) => void;
  media: MediaPick[];
}) {
  const [libOpen, setLibOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [pendingRemove, setPendingRemove] = useState<number | null>(null);

  if (field.type === "list") {
    const items = (Array.isArray(value) ? value : []) as ListItem[];
    const imageSub = field.fields.find((sf) => sf.type === "image");
    const full = items.length >= field.maxItems;
    const blank = () =>
      Object.fromEntries(
        field.fields.map((sf) => [sf.id, sf.type === "lines" ? [] : ""]),
      );

    function update(index: number, id: string, v: unknown) {
      onChange(
        items.map((item, i) => (i === index ? { ...item, [id]: v } : item)),
      );
    }
    function move(index: number, dir: -1 | 1) {
      const to = index + dir;
      if (to < 0 || to >= items.length) return;
      const next = [...items];
      [next[index], next[to]] = [next[to], next[index]];
      onChange(next);
    }
    function removeItem(index: number) {
      onChange(items.filter((_, i) => i !== index));
      setPendingRemove(null);
    }
    function dropItem(targetIndex: number) {
      if (dragIndex === null || dragIndex === targetIndex) return;
      const next = [...items];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIndex, 0, moved);
      onChange(next);
      setDragIndex(null);
      setOverIndex(null);
    }
    function addPhoto(url: string) {
      if (!imageSub || full) return;
      onChange([...items, { ...blank(), [imageSub.id]: url }]);
    }

    return (
      <div>
        <p className={labelClass}>{field.label}</p>
        {field.help ? (
          <p className="mt-1 text-xs text-slate">{field.help}</p>
        ) : null}

        <div className="mt-3 space-y-4">
          {items.map((item, index) => (
            <div
              key={index}
              draggable
              onDragStart={(e) => {
                setDragIndex(index);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (dragIndex === null) return;
                e.preventDefault();
                setOverIndex(index);
              }}
              onDragLeave={() => setOverIndex((cur) => (cur === index ? null : cur))}
              onDrop={(e) => {
                e.preventDefault();
                dropItem(index);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`rounded-2xl border bg-mist/50 p-4 transition ${
                overIndex === index && dragIndex !== index ? "border-gold bg-gold/10" : "border-line"
              } ${dragIndex === index ? "opacity-60" : ""}`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="cursor-grab rounded-lg border border-line bg-white px-2 py-1 text-slate hover:bg-mist active:cursor-grabbing"
                    aria-label={`Drag ${field.itemLabel.toLowerCase()} ${index + 1} to reorder`}
                    title="Drag to reorder"
                    onClick={(e) => e.preventDefault()}
                  >
                    ⋮⋮
                  </button>
                  <p className="text-sm font-extrabold text-navy">
                    {field.itemLabel} {index + 1}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={secondaryBtnClass}
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={secondaryBtnClass}
                    onClick={() => move(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={dangerBtnClass}
                    onClick={() => setPendingRemove(index)}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {field.fields.map((sf) => (
                  <SubFieldEditor
                    key={sf.id}
                    field={sf}
                    value={item[sf.id]}
                    onChange={(v) => update(index, sf.id, v)}
                    media={media}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="mt-3 text-sm text-slate">
            Nothing here yet. Add the first {field.itemLabel.toLowerCase()}.
          </p>
        ) : null}

        <p className="mt-3 text-xs text-slate">
          Drag an item to reorder it, or use the up/down buttons. Press Save to keep your changes.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {imageSub ? (
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => setLibOpen((o) => !o)}
            >
              {libOpen ? "Done adding photos" : "+ Add photos from the library"}
            </button>
          ) : null}
          {!full ? (
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => onChange([...items, blank()])}
            >
              + Add {field.itemLabel.toLowerCase()}
            </button>
          ) : (
            <p className="self-center text-xs text-slate">
              You reached the limit of {field.maxItems}.
            </p>
          )}
        </div>

        {imageSub && libOpen ? (
          <div className="mt-3 rounded-2xl border border-line p-3">
            <p className="mb-2 text-xs text-slate">
              Click a photo to add it ({items.length}/{field.maxItems}). You can
              add more than one.
            </p>
            {media.length === 0 ? (
              <p className="text-sm text-slate">
                No photos in the media library yet. Upload some in Media first.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {media.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => addPhoto(m.url)}
                    disabled={full}
                    className="overflow-hidden rounded-lg border-2 border-line bg-white hover:border-gold disabled:opacity-50"
                    title={m.filename}
                  >
                    <Image
                      src={m.url}
                      alt={m.filename}
                      width={120}
                      height={80}
                      unoptimized
                      className="h-16 w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <ConfirmDialog
          open={pendingRemove !== null}
          title="Confirm Deletion"
          itemName={pendingRemove !== null ? `${field.itemLabel} ${pendingRemove + 1}` : undefined}
          message="Are you sure you want to delete this item? This action cannot be undone."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onCancel={() => setPendingRemove(null)}
          onConfirm={() => {
            if (pendingRemove !== null) removeItem(pendingRemove);
          }}
        />
      </div>
    );
  }

  if (field.type === "lines") {
    return (
      <div>
        <LinesBox
          label={field.label}
          value={value}
          onChange={(v) => onChange(v)}
        />
        {field.help ? (
          <p className="mt-1 text-xs text-slate">{field.help}</p>
        ) : null}
      </div>
    );
  }

  const text = typeof value === "string" ? value : "";
  return (
    <div>
      <label className={labelClass}>
        {field.label}
        {field.type === "textarea" ? (
          <textarea
            className={`${fieldClass} mt-1 min-h-24`}
            value={text}
            maxLength={field.max}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            className={`${fieldClass} mt-1`}
            type="text"
            value={text}
            maxLength={field.max}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </label>
      {field.help ? (
        <p className="mt-1 text-xs text-slate">{field.help}</p>
      ) : null}
    </div>
  );
}

function SubFieldEditor({
  field,
  value,
  onChange,
  media,
}: {
  field: SubField;
  value: unknown;
  onChange: (value: unknown) => void;
  media: MediaPick[];
}) {
  const [picking, setPicking] = useState(false);
  const text = typeof value === "string" ? value : "";

  if (field.type === "lines") {
    return (
      <div>
        <LinesBox label={field.label} value={value} onChange={onChange} />
        {field.help ? (
          <p className="mt-1 text-xs text-slate">{field.help}</p>
        ) : null}
      </div>
    );
  }

  if (field.type === "image") {
    return (
      <div>
        <p className={labelClass}>{field.label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          {text ? (
            <Image
              src={text}
              alt=""
              width={96}
              height={64}
              unoptimized
              className="h-16 w-24 rounded-lg border border-line bg-white object-contain"
            />
          ) : (
            <span className="grid h-16 w-24 place-items-center rounded-lg border border-dashed border-line text-xs text-slate">
              No photo
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <input
              className={fieldClass}
              type="text"
              placeholder="/campus.jpg or https://…"
              value={text}
              onChange={(e) => onChange(e.target.value)}
            />
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => setPicking((p) => !p)}
            >
              {picking ? "Close library" : "Choose from the media library"}
            </button>
          </div>
        </div>

        {picking ? (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {media.length === 0 ? (
              <p className="col-span-full text-sm text-slate">
                No photos in the media library yet. Upload some in Media first.
              </p>
            ) : (
              media.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange(m.url);
                    setPicking(false);
                  }}
                  className="overflow-hidden rounded-lg border-2 border-line bg-white hover:border-gold"
                  title={m.filename}
                >
                  <Image
                    src={m.url}
                    alt={m.filename}
                    width={120}
                    height={80}
                    unoptimized
                    className="h-16 w-full object-cover"
                  />
                </button>
              ))
            )}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <label className={labelClass}>
      {field.label}
      {field.type === "textarea" ? (
        <textarea
          className={`${fieldClass} mt-1 min-h-20`}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={`${fieldClass} mt-1`}
          type="text"
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function LinesBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: unknown;
  onChange: (value: string[]) => void;
}) {
  const lines = Array.isArray(value) ? (value as string[]) : [];
  return (
    <label className={labelClass}>
      {label}
      <textarea
        className={`${fieldClass} mt-1 min-h-28`}
        value={lines.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
    </label>
  );
}
