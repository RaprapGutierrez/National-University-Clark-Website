"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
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
import {
  DEVICES,
  FONT_OPTIONS,
  LAYOUTS,
  SHAPE_PLACEMENTS,
  SHAPE_TYPES,
  TYPOGRAPHY_ROLES,
  cleanSiteDesign,
  emptySiteDesign,
  fontStylesheetUrl,
  mergeSiteDesign,
  newShape,
  type Device,
  type LayoutId,
  type ResponsiveSectionStyle,
  type SectionStyle,
  type Shape,
  type ShapeType,
  type SiteDesign,
  type Typography,
  type TypographyRole,
} from "@/lib/cms/site-design";
import type { SectionRef } from "@/lib/cms/site-design-refs";
import { applySiteDesign } from "@/lib/site-design-dom";

type ToastTone = "success" | "info" | "error";
type Notify = (toast: { tone: ToastTone; text: string }) => void;
type Section = { id: string; title: string; help?: string };
type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};
/** An element picked inside the selected section in the workspace preview. */
type ElementSel = {
  tag: string;
  index: number;
  role: TypographyRole | null;
  kind:
    | "heading"
    | "paragraph"
    | "button"
    | "link"
    | "image"
    | "caption"
    | "text";
  label: string;
};
type ScopeMode = "page" | "site";
type SectionNumberKey =
  | "width"
  | "maxWidth"
  | "height"
  | "minHeight"
  | "paddingTop"
  | "paddingBottom"
  | "paddingLeft"
  | "paddingRight"
  | "columnGap"
  | "rowGap"
  | "borderWidth"
  | "radius";
type PanelId =
  | "sections"
  | "typography"
  | "layout"
  | "shapes"
  | "background"
  | "spacing"
  | "borders"
  | "responsive";

const DEVICE_WIDTH: Record<Device, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

const DEVICE_LABEL: Record<Device, string> = {
  desktop: "Computer",
  tablet: "Tablet",
  mobile: "Mobile",
};

const PANELS: { id: PanelId; label: string; icon: string }[] = [
  { id: "sections", label: "Sections", icon: "☰" },
  { id: "typography", label: "Fonts & Text", icon: "Aa" },
  { id: "layout", label: "Section Layout", icon: "▦" },
  { id: "shapes", label: "Decorative Shapes", icon: "◇" },
  { id: "background", label: "Backgrounds", icon: "▨" },
  { id: "spacing", label: "Spacing", icon: "↔" },
  { id: "borders", label: "Borders & Corners", icon: "▢" },
  { id: "responsive", label: "Device Layout", icon: "▤" },
];

const LAYOUT_SHAPES: Record<LayoutId, number[]> = {
  full: [100],
  "two-column": [50, 50],
  "three-column": [33, 33, 34],
  "four-column": [25, 25, 25, 25],
  "image-left": [45, 55],
  "image-right": [55, 45],
  "image-grid": [33, 33, 34],
  "card-grid": [25, 25, 25, 25],
  centered: [60],
  split: [50, 50],
  asymmetric: [65, 35],
  "text-over-image": [80],
};

const pathOf = (value: string) =>
  value.split(/[?#]/)[0].replace(/(.)\/+$/, "$1") || "/";

/* One-click presets, so administrators rarely adjust properties by hand. */
type TypographyPreset = {
  id: string;
  label: string;
  values: Partial<Record<TypographyRole, Typography>>;
};

const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: "modern",
    label: "Modern",
    values: {
      "main-headings": { fontFamily: "Poppins", weight: 700 },
      "section-headings": { fontFamily: "Poppins", weight: 600 },
      subheadings: { fontFamily: "Inter", weight: 600 },
      paragraphs: { fontFamily: "Inter", weight: 400, lineHeight: 1.6 },
      buttons: { fontFamily: "Inter", weight: 600 },
      "navigation-links": { fontFamily: "Inter", weight: 600 },
      captions: { fontFamily: "Inter", weight: 400 },
    },
  },
  {
    id: "professional",
    label: "Professional",
    values: {
      "main-headings": { fontFamily: "Montserrat", weight: 700 },
      "section-headings": { fontFamily: "Montserrat", weight: 700 },
      subheadings: { fontFamily: "Montserrat", weight: 600 },
      paragraphs: { fontFamily: "Inter", weight: 400, lineHeight: 1.6 },
      buttons: {
        fontFamily: "Montserrat",
        weight: 600,
        transform: "uppercase",
      },
      "navigation-links": { fontFamily: "Inter", weight: 500 },
      captions: { fontFamily: "Inter", weight: 400 },
    },
  },
  {
    id: "classic",
    label: "Classic",
    values: {
      "main-headings": { fontFamily: "Playfair Display", weight: 700 },
      "section-headings": { fontFamily: "Playfair Display", weight: 700 },
      subheadings: { fontFamily: "Merriweather", weight: 700 },
      paragraphs: { fontFamily: "Source Sans 3", weight: 400, lineHeight: 1.7 },
      buttons: { fontFamily: "Source Sans 3", weight: 600 },
      "navigation-links": { fontFamily: "Source Sans 3", weight: 500 },
      captions: { fontFamily: "Source Sans 3", weight: 400 },
    },
  },
  {
    id: "minimal",
    label: "Minimal",
    values: {
      "main-headings": { fontFamily: "Inter", weight: 600 },
      "section-headings": { fontFamily: "Inter", weight: 600 },
      subheadings: { fontFamily: "Inter", weight: 500 },
      paragraphs: { fontFamily: "Inter", weight: 400, lineHeight: 1.7 },
      buttons: { fontFamily: "Inter", weight: 500 },
      "navigation-links": { fontFamily: "Inter", weight: 400 },
      captions: { fontFamily: "Inter", weight: 400 },
    },
  },
];

const COLOR_PRESETS: {
  id: string;
  label: string;
  background: string;
  heading: string;
  text: string;
}[] = [
  {
    id: "official",
    label: "NU Clark Official",
    background: "#ffffff",
    heading: "#1f2f7a",
    text: "#5c6b8a",
  },
  {
    id: "light",
    label: "Light",
    background: "#f8fafc",
    heading: "#1f2f7a",
    text: "#334155",
  },
  {
    id: "dark",
    label: "Dark",
    background: "#111827",
    heading: "#ffffff",
    text: "#e5e7eb",
  },
  {
    id: "neutral",
    label: "Neutral",
    background: "#f3f4f6",
    heading: "#374151",
    text: "#4b5563",
  },
];

const BUTTON_PRESETS: { id: string; label: string; style: Typography }[] = [
  {
    id: "filled",
    label: "Filled",
    style: {
      background: "#2f54b0",
      color: "#ffffff",
      borderWidth: 2,
      borderColor: "#2f54b0",
      radius: 8,
      paddingX: 22,
      paddingY: 10,
      weight: 600,
    },
  },
  {
    id: "outline",
    label: "Outline",
    style: {
      background: "#ffffff",
      color: "#2f54b0",
      borderWidth: 2,
      borderColor: "#2f54b0",
      radius: 8,
      paddingX: 20,
      paddingY: 9,
      weight: 600,
    },
  },
  {
    id: "rounded",
    label: "Rounded",
    style: {
      background: "#2f54b0",
      color: "#ffffff",
      borderWidth: 2,
      borderColor: "#2f54b0",
      radius: 60,
      paddingX: 24,
      paddingY: 11,
      weight: 600,
    },
  },
  {
    id: "square",
    label: "Square",
    style: {
      background: "#2f54b0",
      color: "#ffffff",
      borderWidth: 2,
      borderColor: "#2f54b0",
      radius: 0,
      paddingX: 22,
      paddingY: 10,
      weight: 600,
    },
  },
];

/** Whole-page looks: typography + colors only. Never touches content. */
const DESIGN_PRESETS: (TypographyPreset & { desc: string })[] = [
  {
    id: "professional-look",
    label: "Professional",
    desc: "Montserrat headings, navy text",
    values: {
      "main-headings": {
        fontFamily: "Montserrat",
        weight: 700,
        color: "#1f2f7a",
      },
      "section-headings": {
        fontFamily: "Montserrat",
        weight: 700,
        color: "#1f2f7a",
      },
      subheadings: { fontFamily: "Montserrat", weight: 600, color: "#1f2f7a" },
      paragraphs: {
        fontFamily: "Inter",
        weight: 400,
        lineHeight: 1.6,
        color: "#5c6b8a",
      },
      buttons: {
        fontFamily: "Montserrat",
        weight: 600,
        transform: "uppercase",
        background: "#1f2f7a",
        color: "#ffffff",
        borderWidth: 2,
        borderColor: "#1f2f7a",
        radius: 8,
        paddingX: 20,
        paddingY: 10,
      },
      "navigation-links": {
        fontFamily: "Inter",
        weight: 500,
        color: "#1f2f7a",
      },
      captions: { fontFamily: "Inter", weight: 400, color: "#5c6b8a" },
    },
  },
  {
    id: "modern-university",
    label: "Modern University",
    desc: "Poppins headings, gold buttons",
    values: {
      "main-headings": { fontFamily: "Poppins", weight: 700, color: "#1f2f7a" },
      "section-headings": {
        fontFamily: "Poppins",
        weight: 600,
        color: "#1f2f7a",
      },
      subheadings: { fontFamily: "Inter", weight: 600, color: "#1f2f7a" },
      paragraphs: {
        fontFamily: "Inter",
        weight: 400,
        lineHeight: 1.6,
        color: "#334155",
      },
      buttons: {
        fontFamily: "Inter",
        weight: 700,
        background: "#f5c518",
        color: "#1f2f7a",
        borderWidth: 2,
        borderColor: "#f5c518",
        radius: 60,
        paddingX: 22,
        paddingY: 10,
      },
      "navigation-links": {
        fontFamily: "Inter",
        weight: 600,
        color: "#1f2f7a",
      },
      captions: { fontFamily: "Inter", weight: 400, color: "#5c6b8a" },
    },
  },
  {
    id: "clean-minimal",
    label: "Clean and Minimal",
    desc: "Simple Inter, calm neutrals",
    values: {
      "main-headings": { fontFamily: "Inter", weight: 600, color: "#111827" },
      "section-headings": {
        fontFamily: "Inter",
        weight: 600,
        color: "#111827",
      },
      subheadings: { fontFamily: "Inter", weight: 500, color: "#111827" },
      paragraphs: {
        fontFamily: "Inter",
        weight: 400,
        lineHeight: 1.7,
        color: "#374151",
      },
      buttons: {
        fontFamily: "Inter",
        weight: 500,
        background: "#ffffff",
        color: "#111827",
        borderWidth: 2,
        borderColor: "#111827",
        radius: 8,
        paddingX: 20,
        paddingY: 9,
      },
      "navigation-links": {
        fontFamily: "Inter",
        weight: 400,
        color: "#111827",
      },
      captions: { fontFamily: "Inter", weight: 400, color: "#6b7280" },
    },
  },
  {
    id: "bold-modern",
    label: "Bold and Modern",
    desc: "Large Poppins headings, strong buttons",
    values: {
      "main-headings": {
        fontFamily: "Poppins",
        weight: 800,
        color: "#1f2f7a",
        sizes: { desktop: 52 },
      },
      "section-headings": {
        fontFamily: "Poppins",
        weight: 700,
        color: "#1f2f7a",
        sizes: { desktop: 36 },
      },
      subheadings: { fontFamily: "Poppins", weight: 600, color: "#1f2f7a" },
      paragraphs: {
        fontFamily: "Inter",
        weight: 500,
        lineHeight: 1.6,
        color: "#334155",
      },
      buttons: {
        fontFamily: "Poppins",
        weight: 700,
        background: "#2f54b0",
        color: "#ffffff",
        borderWidth: 2,
        borderColor: "#2f54b0",
        radius: 6,
        paddingX: 24,
        paddingY: 12,
      },
      "navigation-links": {
        fontFamily: "Poppins",
        weight: 600,
        color: "#1f2f7a",
      },
      captions: { fontFamily: "Inter", weight: 400, color: "#5c6b8a" },
    },
  },
];

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function styleOf(design: SiteDesign, id: string): SectionStyle {
  return (
    design.customSections.find((section) => section.id === id)?.style ??
    design.sections[id] ??
    {}
  );
}

/** Returns a style object that can be edited in place. */
function styleIn(design: SiteDesign, id: string): SectionStyle {
  const custom = design.customSections.find((section) => section.id === id);
  if (custom) return custom.style;
  if (!design.sections[id]) design.sections[id] = {};
  return design.sections[id];
}

type InspectorTab = "design" | "layout" | "text" | "shapes" | "device";
type LayerItem = ElementSel & { text: string };

const INSPECTOR_TABS: { id: InspectorTab; label: string; icon: string }[] = [
  { id: "design", label: "Design", icon: "◐" },
  { id: "layout", label: "Layout", icon: "▦" },
  { id: "text", label: "Text", icon: "Aa" },
  { id: "shapes", label: "Shapes", icon: "◇" },
  { id: "device", label: "Devices", icon: "▤" },
];

const ZOOM_STEPS = [25, 50, 75, 100, 150, 200];

const LAYER_ICON: Record<ElementSel["kind"], string> = {
  heading: "H",
  paragraph: "¶",
  button: "▭",
  link: "↗",
  image: "▣",
  caption: "c",
  text: "T",
};

const ELEMENT_SELECTOR = "h1,h2,h3,h4,p,a,button,img,figcaption,small";

/** Describes an element inside a section so it can be picked and styled. */
function describeElement(el: HTMLElement, section: Element): ElementSel {
  const tag = el.tagName.toLowerCase();
  const index = Array.from(section.querySelectorAll(tag)).indexOf(el);
  let role: TypographyRole | null = null;
  let kind: ElementSel["kind"] = "text";
  let label = "Text";
  if (tag === "h1") {
    role = "main-headings";
    kind = "heading";
    label = "Main heading";
  } else if (tag === "h2") {
    role = "section-headings";
    kind = "heading";
    label = "Heading";
  } else if (tag === "h3" || tag === "h4") {
    role = "subheadings";
    kind = "heading";
    label = "Subheading";
  } else if (tag === "p") {
    role = "paragraphs";
    kind = "paragraph";
    label = "Paragraph";
  } else if (tag === "a" || tag === "button") {
    const inNav = Boolean(el.closest("nav"));
    role = inNav ? "navigation-links" : "buttons";
    kind = inNav ? "link" : "button";
    label = inNav ? "Navigation link" : "Button";
  } else if (tag === "figcaption" || tag === "small") {
    role = "captions";
    kind = "caption";
    label = "Caption";
  } else if (tag === "img") {
    kind = "image";
    label = "Photo";
  }
  return { tag, index, role, kind, label };
}

export default function SiteDesignEditor({
  route,
  pageTitle,
  sections,
  media,
  onEditSection,
  onDirtyChange,
  onNotify,
}: {
  route: string;
  pageTitle: string;
  sections: Section[];
  media: MediaPick[];
  onEditSection: (id: string) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onNotify?: Notify;
}) {
  const currentPath = pathOf(route);
  const [scopeMode, setScopeMode] = useState<ScopeMode>("page");
  const scope = scopeMode === "site" ? "*" : currentPath;

  const [design, setDesign] = useState<SiteDesign>(emptySiteDesign);
  const [savedJson, setSavedJson] = useState("{}");
  const [published, setPublished] = useState<SiteDesign>(emptySiteDesign);
  const [siteDraft, setSiteDraft] = useState<SiteDesign | null>(null);
  const [sitePublished, setSitePublished] = useState<SiteDesign | null>(null);
  const [refs, setRefs] = useState<SectionRef[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [history, setHistory] = useState<SiteDesign[]>([]);
  const [future, setFuture] = useState<SiteDesign[]>([]);
  const [panel, setPanel] = useState<PanelId>("sections");
  const [device, setDevice] = useState<Device>("desktop");
  const [compare, setCompare] = useState<"draft" | "published">("draft");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shapeId, setShapeId] = useState<string | null>(null);
  const [typographyRole, setTypographyRole] =
    useState<TypographyRole>("section-headings");
  const [sectionOverride, setSectionOverride] = useState(false);

  const [frameDoc, setFrameDoc] = useState<Document | null>(null);
  const [blocked, setBlocked] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapWidth, setWrapWidth] = useState(0);
  const [wrapHeight, setWrapHeight] = useState(0);

  /* ---- focused section workspace ---- */
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceDoc, setWorkspaceDoc] = useState<Document | null>(null);
  const [workspaceBlocked, setWorkspaceBlocked] = useState(false);
  const workspaceFrameRef = useRef<HTMLIFrameElement>(null);
  const workspaceWrapRef = useRef<HTMLDivElement>(null);
  const [workspaceWrapWidth, setWorkspaceWrapWidth] = useState(0);
  const [workspaceWrapHeight, setWorkspaceWrapHeight] = useState(0);
  const [elementSel, setElementSel] = useState<ElementSel | null>(null);
  /** Layout box of the selected section inside the workspace iframe. */
  const [cropRect, setCropRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("design");
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [layers, setLayers] = useState<LayerItem[]>([]);

  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [pendingScope, setPendingScope] = useState<ScopeMode | null>(null);
  const [confirmCustomDelete, setConfirmCustomDelete] = useState<string | null>(
    null,
  );
  const [confirmSectionReset, setConfirmSectionReset] = useState<string | null>(
    null,
  );
  const [confirmDraftReset, setConfirmDraftReset] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [presetPreview, setPresetPreview] = useState<{
    label: string;
    design: SiteDesign;
  } | null>(null);
  const [confirmShapeDelete, setConfirmShapeDelete] = useState<string | null>(
    null,
  );
  const [customEditId, setCustomEditId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customText, setCustomText] = useState("");
  const [customImage, setCustomImage] = useState("");

  const dirty = JSON.stringify(design) !== savedJson;

  const notify = useCallback<Notify>((toast) => onNotify?.(toast), [onNotify]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      setWrapWidth(el.clientWidth);
      setWrapHeight(el.clientHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* ---- load draft, published design, and section fingerprints ---- */

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setFrameDoc(null);
    setSelectedId(null);
    setShapeId(null);
    setWorkspaceOpen(false);
    setElementSel(null);

    Promise.all([
      adminFetch(`/api/admin/site-design?scope=${encodeURIComponent(scope)}`),
      fetch(`/api/site-design?path=${encodeURIComponent(currentPath)}`).then(
        (res) => (res.ok ? res.json() : Promise.resolve({ refs: [] })),
      ),
    ])
      .then(async ([res, publicJson]) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok)
          throw new Error(json.error || "Could not load the design.");
        if (cancelled) return;
        const nextDraft = cleanSiteDesign(json.draft ?? emptySiteDesign());
        const nextPublished = cleanSiteDesign(
          json.published ?? emptySiteDesign(),
        );
        setDesign(nextDraft);
        setSavedJson(JSON.stringify(nextDraft));
        setPublished(nextPublished);
        setSiteDraft(json.siteDraft ? cleanSiteDesign(json.siteDraft) : null);
        setSitePublished(
          json.sitePublished ? cleanSiteDesign(json.sitePublished) : null,
        );
        setRefs(Array.isArray(publicJson.refs) ? publicJson.refs : []);
        setHistory([]);
        setFuture([]);
        setCompare("draft");
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Could not load the design.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, currentPath, reloadKey]);

  /* ---- effective design (site-wide styles plus this page's overrides) ---- */

  const effective = useMemo(
    () =>
      scopeMode === "page" && siteDraft
        ? mergeSiteDesign(siteDraft, design)
        : design,
    [scopeMode, siteDraft, design],
  );

  const publishedEffective = useMemo(
    () =>
      scopeMode === "page" && sitePublished
        ? mergeSiteDesign(sitePublished, published)
        : published,
    [scopeMode, sitePublished, published],
  );

  const previewDesign =
    compare === "published"
      ? publishedEffective
      : (presetPreview?.design ?? effective);

  const customHere = useMemo(
    () =>
      effective.customSections.filter((section) =>
        scopeMode === "site"
          ? section.path === "*"
          : section.path === "*" || section.path === currentPath,
      ),
    [effective, scopeMode, currentPath],
  );

  const allIds = useMemo(() => {
    const built = sections.map((section) => section.id);
    const custom = customHere.map((section) => section.id);
    const allowed = new Set([...built, ...custom]);
    const ordered = effective.order.filter((id) => allowed.has(id));
    return Array.from(new Set([...ordered, ...built, ...custom]));
  }, [sections, customHere, effective.order]);

  const selectedStyle = selectedId ? styleOf(effective, selectedId) : undefined;
  const selectedCustom = selectedId
    ? customHere.find((section) => section.id === selectedId)
    : undefined;
  const selectedShape = selectedStyle?.shapes?.find(
    (shape) => shape.id === shapeId,
  );

  function titleOf(id: string) {
    return (
      sections.find((section) => section.id === id)?.title ??
      customHere.find((section) => section.id === id)?.title ??
      id
    );
  }

  /* ---- history ---- */

  function commit(next: SiteDesign) {
    const cleaned = cleanSiteDesign(next);
    const before = JSON.stringify(design);
    const after = JSON.stringify(cleaned);
    if (before === after) return;
    setHistory((items) => [...items.slice(-49), clone(design)]);
    setFuture([]);
    setDesign(cleaned);
    setPresetPreview(null);
  }

  function undo() {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture((items) => [clone(design), ...items.slice(0, 49)]);
    setHistory((items) => items.slice(0, -1));
    setDesign(previous);
  }

  function redo() {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((items) => [...items.slice(-49), clone(design)]);
    setFuture((items) => items.slice(1));
    setDesign(next);
  }

  // Ctrl/Cmd + Z and Shift + Ctrl/Cmd + Z (or Ctrl + Y), except while typing
  // in a field, where the browser's own text undo should win.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
          target.isContentEditable)
      )
        return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // undo/redo read design/history/future, all listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, history, future]);

  /* ---- section changes ---- */

  function updateSectionStyle(id: string, patch: Partial<SectionStyle>) {
    const next = clone(design);
    Object.assign(styleIn(next, id), patch);
    commit(next);
  }

  function setOrder(order: string[]) {
    const next = clone(design);
    next.order = Array.from(new Set(order));
    commit(next);
  }

  function reorder(fromId: string, toId: string) {
    const ids = [...allIds];
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from < 0 || to < 0 || from === to) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setOrder(ids);
  }

  function moveSection(id: string, direction: -1 | 1) {
    const index = allIds.indexOf(id);
    const target = allIds[index + direction];
    if (target) reorder(id, target);
  }

  function addCustomSection() {
    const id = `custom-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const next = clone(design);
    next.customSections.push({
      id,
      path: scopeMode === "site" ? "*" : currentPath,
      after: selectedId ?? undefined,
      title: "New section",
      text: "Add your text here.",
      style: { layout: "centered" },
    });
    const index = selectedId ? next.order.indexOf(selectedId) : -1;
    if (index >= 0) next.order.splice(index + 1, 0, id);
    else next.order.push(id);
    commit(next);
    setSelectedId(id);
    setPanel("sections");
    setCompare("draft");
  }

  function duplicateSection(id: string) {
    const newId = `custom-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const source = customHere.find((section) => section.id === id);
    const next = clone(design);
    if (source) {
      next.customSections.push({
        ...clone(source),
        id: newId,
        title: `${source.title} (copy)`,
        after: id,
      });
    } else {
      next.customSections.push({
        id: newId,
        path: scopeMode === "site" ? "*" : currentPath,
        after: id,
        title: `${titleOf(id)} (copy)`,
        text: "",
        style: clone(styleOf(effective, id)),
      });
    }
    const index = next.order.indexOf(id);
    if (index >= 0) next.order.splice(index + 1, 0, newId);
    else next.order.push(newId);
    commit(next);
    setSelectedId(newId);
    setCompare("draft");
  }

  function deleteCustomSection(id: string) {
    const next = clone(design);
    next.customSections = next.customSections.filter(
      (section) => section.id !== id,
    );
    delete next.sections[id];
    next.order = next.order.filter((item) => item !== id);
    commit(next);
    if (selectedId === id) setSelectedId(null);
    setConfirmCustomDelete(null);
  }

  function resetSectionStyle(id: string) {
    const next = clone(design);
    const custom = next.customSections.find((section) => section.id === id);
    if (custom) custom.style = { layout: "centered" };
    else delete next.sections[id];
    commit(next);
    setConfirmSectionReset(null);
  }

  function clearActiveSection() {
    setSelectedId(null);
    setShapeId(null);
    setElementSel(null);
  }

  /* ---- typography ---- */

  function updateTypography(role: TypographyRole, patch: Partial<Typography>) {
    const next = clone(design);
    if (sectionOverride && selectedId) {
      const style = styleIn(next, selectedId);
      const typography = { ...style.typography };
      typography[role] = { ...typography[role], ...patch };
      style.typography = typography;
    } else {
      next.typography[role] = { ...next.typography[role], ...patch };
    }
    commit(next);
  }

  const currentTypography: Typography =
    (sectionOverride && selectedId
      ? selectedStyle?.typography?.[typographyRole]
      : effective.typography[typographyRole]) ?? {};

  function buildPresetDesign(preset: TypographyPreset): SiteDesign {
    const next = clone(design);
    for (const role of TYPOGRAPHY_ROLES) {
      const values = preset.values[role.id];
      if (!values) continue;
      next.typography[role.id] = { ...next.typography[role.id], ...values };
    }
    return cleanSiteDesign(next);
  }

  /** Shows a preset in the preview without applying it yet. */
  function previewPreset(preset: TypographyPreset) {
    setCompare("draft");
    setPresetPreview({
      label: preset.label,
      design: buildPresetDesign(preset),
    });
  }

  function applyColorPreset(preset: (typeof COLOR_PRESETS)[number]) {
    if (!selectedId) {
      notify({
        tone: "info",
        text: "Select a section first, then apply a color preset.",
      });
      return;
    }
    const next = clone(design);
    const style = styleIn(next, selectedId);
    style.background = preset.background;
    const typography = { ...style.typography };
    for (const role of [
      "main-headings",
      "section-headings",
      "subheadings",
    ] as TypographyRole[]) {
      typography[role] = { ...typography[role], color: preset.heading };
    }
    for (const role of ["paragraphs", "captions"] as TypographyRole[]) {
      typography[role] = { ...typography[role], color: preset.text };
    }
    style.typography = typography;
    commit(next);
  }

  function applyButtonPreset(preset: (typeof BUTTON_PRESETS)[number]) {
    if (!selectedId) {
      notify({
        tone: "info",
        text: "Select a section first, then choose a button style.",
      });
      return;
    }
    const next = clone(design);
    const style = styleIn(next, selectedId);
    style.typography = {
      ...style.typography,
      buttons: { ...style.typography?.buttons, ...preset.style },
    };
    commit(next);
  }

  /* ---- shapes ---- */

  function addShape(type: ShapeType = "rounded-rectangle") {
    if (!selectedId) return;
    const next = clone(design);
    const style = styleIn(next, selectedId);
    const shape = newShape((style.shapes ?? []).length + 1);
    shape.type = type;
    if (type === "circle") {
      shape.width = 160;
      shape.height = 160;
    } else if (type === "line") {
      shape.width = 320;
      shape.height = 6;
    } else if (
      type === "wave" ||
      type === "curved-divider" ||
      type === "diagonal-divider"
    ) {
      shape.width = 320;
      shape.height = 70;
    } else if (type === "dots") {
      shape.width = 260;
      shape.height = 130;
    }
    style.shapes = [...(style.shapes ?? []), shape];
    commit(next);
    setShapeId(shape.id);
    setCompare("draft");
  }

  function updateShape(patch: Partial<Shape>) {
    if (!selectedId || !shapeId) return;
    const next = clone(design);
    const style = styleIn(next, selectedId);
    style.shapes = (style.shapes ?? []).map((shape) =>
      shape.id === shapeId ? { ...shape, ...patch } : shape,
    );
    commit(next);
  }

  function deleteShape(id: string) {
    if (!selectedId) return;
    const next = clone(design);
    const style = styleIn(next, selectedId);
    style.shapes = (style.shapes ?? []).filter((shape) => shape.id !== id);
    commit(next);
    if (shapeId === id) setShapeId(null);
    setConfirmShapeDelete(null);
  }

  /* ---- responsive overrides ---- */

  function updateResponsive(patch: Partial<ResponsiveSectionStyle>) {
    if (!selectedId || !selectedStyle) return;
    const deviceStyle = selectedStyle.responsive?.[device] ?? {};
    updateSectionStyle(selectedId, {
      responsive: {
        ...selectedStyle.responsive,
        [device]: { ...deviceStyle, ...patch },
      },
    });
  }

  function clearResponsive() {
    if (!selectedId || !selectedStyle?.responsive) return;
    const next = clone(selectedStyle.responsive);
    delete next[device];
    updateSectionStyle(selectedId, { responsive: next });
  }

  /* ---- save, publish, reset ---- */

  async function saveDraft(): Promise<SiteDesign | null> {
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/site-design", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, design }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save the design.");
      const saved = cleanSiteDesign(json.design ?? design);
      setDesign(saved);
      setSavedJson(JSON.stringify(saved));
      setHistory([]);
      setFuture([]);
      notify({
        tone: "success",
        text: "Design draft saved. The live website still shows the published design.",
      });
      return saved;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not save.";
      setError(message);
      notify({ tone: "error", text: message });
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    const saved = dirty ? await saveDraft() : design;
    if (!saved) return;
    setPublishing(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/site-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(json.error || "Could not publish the design.");
      setPublished(cleanSiteDesign(json.design ?? saved));
      if (scopeMode === "site")
        setSitePublished(cleanSiteDesign(json.design ?? saved));
      setCompare("draft");
      notify({
        tone: "success",
        text:
          scopeMode === "site"
            ? "Published. The new design is now on every page."
            : "Published. The new design is now on this page.",
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not publish.";
      setError(message);
      notify({ tone: "error", text: message });
    } finally {
      setPublishing(false);
    }
  }

  async function resetDraft() {
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch(
        `/api/admin/site-design?scope=${encodeURIComponent(scope)}`,
        { method: "DELETE" },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not reset the draft.");
      const restored = cleanSiteDesign(json.design ?? emptySiteDesign());
      setDesign(restored);
      setSavedJson(JSON.stringify(restored));
      setHistory([]);
      setFuture([]);
      setSelectedId(null);
      setConfirmDraftReset(false);
      notify({ tone: "success", text: "Draft reset to the published design." });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not reset.";
      setError(message);
      notify({ tone: "error", text: message });
    } finally {
      setSaving(false);
    }
  }

  function requestScope(next: ScopeMode) {
    if (next === scopeMode) return;
    if (dirty) setPendingScope(next);
    else setScopeMode(next);
  }

  /* ---- preview ---- */

  useEffect(() => {
    if (!frameDoc) return;
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const target = event.target as Element | null;
      const section = target?.closest?.("[data-cms-design-section]");
      if (!section) return;
      const id = section.getAttribute("data-cms-design-section");
      if (id) {
        setSelectedId(id);
        setShapeId(null);
        setElementSel(null);
        setPanel("sections");
        setCompare("draft");
        // Clicking a section opens its focused editing workspace.
        setWorkspaceOpen(true);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedId(null);
        setShapeId(null);
      }
    };
    frameDoc.addEventListener("click", onClick, true);
    frameDoc.addEventListener("keydown", onKey, true);
    return () => {
      frameDoc.removeEventListener("click", onClick, true);
      frameDoc.removeEventListener("keydown", onKey, true);
    };
  }, [frameDoc]);

  useEffect(() => {
    if (!frameDoc) return;
    return applySiteDesign(frameDoc, previewDesign, refs, {
      showBoundaries: compare === "draft",
      selectedId: compare === "draft" ? selectedId : null,
    });
  }, [frameDoc, previewDesign, refs, compare, selectedId]);

  // Load the chosen fonts in the editor itself so the typography sample
  // text shows the real font while it is being adjusted.
  useEffect(() => {
    const url = fontStylesheetUrl(previewDesign);
    if (!url) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    document.head.append(link);
    return () => link.remove();
  }, [previewDesign]);

  /* ---- section workspace preview ---- */

  function closeWorkspace() {
    setWorkspaceOpen(false);
    setElementSel(null);
    setWorkspaceDoc(null);
    setWorkspaceBlocked(false);
    setInspectorTab("design");
    setZoom("fit");
  }

  useEffect(() => {
    if (!workspaceOpen) return;
    const el = workspaceWrapRef.current;
    if (!el) return;
    const update = () => {
      setWorkspaceWrapWidth(el.clientWidth);
      setWorkspaceWrapHeight(el.clientHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [workspaceOpen]);

  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc) return;
    const cleanupApply = applySiteDesign(workspaceDoc, previewDesign, refs, {
      showBoundaries: true,
      selectedId,
    });
    let styleEl: HTMLStyleElement | null = null;
    let marked: HTMLElement | null = null;
    if (selectedId && elementSel) {
      const escape = (id: string) =>
        workspaceDoc.defaultView?.CSS?.escape?.(id) ?? id.replace(/"/g, "");
      const section = workspaceDoc.querySelector(
        `[data-cms-design-section="${escape(selectedId)}"]`,
      );
      const found = section?.querySelectorAll(elementSel.tag)?.[
        elementSel.index
      ] as HTMLElement | undefined;
      if (found) {
        marked = found;
        found.setAttribute("data-cms-design-element-selected", "");
        styleEl = workspaceDoc.createElement("style");
        styleEl.setAttribute("data-cms-element-style", "");
        styleEl.textContent =
          "[data-cms-design-element-selected]{outline:3px solid #2f54b0!important;outline-offset:2px}";
        workspaceDoc.head.append(styleEl);
      }
    }
    return () => {
      marked?.removeAttribute("data-cms-design-element-selected");
      styleEl?.remove();
      cleanupApply();
    };
  }, [
    workspaceOpen,
    workspaceDoc,
    previewDesign,
    refs,
    selectedId,
    elementSel,
  ]);

  // Measure the selected section so the workspace preview can show *only*
  // that section, cropped from the live page (no other sections around it).
  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc || !selectedId) {
      setCropRect(null);
      return;
    }
    const escape = (id: string) =>
      workspaceDoc.defaultView?.CSS?.escape?.(id) ?? id.replace(/"/g, "");
    let observer: ResizeObserver | null = null;
    let frame = 0;
    const measure = () => {
      const section = workspaceDoc.querySelector(
        `[data-cms-design-section="${escape(selectedId)}"]`,
      ) as HTMLElement | null;
      if (!section) {
        setCropRect(null);
        return;
      }
      const win = workspaceDoc.defaultView;
      const rect = section.getBoundingClientRect();
      const next = {
        x: rect.left + (win?.scrollX ?? 0),
        y: rect.top + (win?.scrollY ?? 0),
        w: rect.width,
        h: rect.height,
      };
      setCropRect((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.w === next.w &&
        prev.h === next.h
          ? prev
          : next,
      );
      if (!observer) {
        observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(measure);
        });
        observer.observe(section);
      }
    };
    measure();
    const win = workspaceDoc.defaultView;
    win?.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      win?.removeEventListener("resize", measure);
    };
  }, [workspaceOpen, workspaceDoc, selectedId, previewDesign, refs]);

  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc) return;
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const target = event.target as Element | null;
      const section = target?.closest?.(
        "[data-cms-design-section]",
      ) as HTMLElement | null;
      const id = section?.getAttribute("data-cms-design-section");
      if (!section || !id) return;
      if (id !== selectedId) {
        setSelectedId(id);
        setShapeId(null);
        setElementSel(null);
        return;
      }
      const el = target?.closest?.(
        "h1,h2,h3,h4,p,a,button,img,figcaption,small",
      ) as HTMLElement | null;
      if (!el || !section.contains(el) || el === section) {
        setElementSel(null);
        return;
      }
      const sel = describeElement(el, section);
      setElementSel(sel);
      if (sel.role) {
        setTypographyRole(sel.role);
        setSectionOverride(true);
        setInspectorTab("text");
      } else {
        setInspectorTab("design");
      }
    };
    workspaceDoc.addEventListener("click", onClick, true);
    return () => workspaceDoc.removeEventListener("click", onClick, true);
  }, [workspaceOpen, workspaceDoc, selectedId]);

  useEffect(() => {
    if (!workspaceOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (elementSel) setElementSel(null);
      else closeWorkspace();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [workspaceOpen, elementSel]);

  // Escape pressed while focus is inside the workspace preview iframe does
  // not reach the parent window, so listen there too.
  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (elementSel) setElementSel(null);
      else closeWorkspace();
    };
    workspaceDoc.addEventListener("keydown", onKey, true);
    return () => workspaceDoc.removeEventListener("keydown", onKey, true);
  }, [workspaceOpen, workspaceDoc, elementSel]);

  const targetWidth = DEVICE_WIDTH[device];
  const frameScale = wrapWidth > 0 ? Math.min(1, wrapWidth / targetWidth) : 1;
  const workspaceScale =
    workspaceWrapWidth > 0 ? Math.min(1, workspaceWrapWidth / targetWidth) : 1;
  // Only crop to the section when it really has a box (hidden = 0x0).
  const crop = cropRect && cropRect.w >= 2 && cropRect.h >= 2 ? cropRect : null;
  const sectionMissing = Boolean(workspaceDoc && selectedId && !crop);
  // "Fit" scale for the cropped section; a fixed zoom overrides it.
  const fitScale =
    crop && workspaceWrapWidth > 0
      ? Math.min(
          1,
          Math.max(1, workspaceWrapWidth - 64) / crop.w,
          workspaceWrapHeight > 64 ? (workspaceWrapHeight - 64) / crop.h : 1,
        )
      : workspaceScale;
  const cropScale = zoom === "fit" ? Math.max(0.1, fitScale) : zoom / 100;

  function zoomBy(direction: -1 | 1) {
    const current = Math.round(cropScale * 100);
    const next =
      direction === 1
        ? ZOOM_STEPS.find((step) => step > current)
        : [...ZOOM_STEPS].reverse().find((step) => step < current);
    if (next) setZoom(next);
  }

  function switchSection(id: string) {
    setSelectedId(id);
    setShapeId(null);
    setElementSel(null);
    setInspectorTab("design");
  }

  function stepSection(direction: -1 | 1) {
    if (!selectedId) return;
    const target = allIds[allIds.indexOf(selectedId) + direction];
    if (target) switchSection(target);
  }

  function selectLayer(layer: LayerItem) {
    setElementSel({
      tag: layer.tag,
      index: layer.index,
      role: layer.role,
      kind: layer.kind,
      label: layer.label,
    });
    if (layer.role) {
      setTypographyRole(layer.role);
      setSectionOverride(true);
      setInspectorTab("text");
    } else {
      setInspectorTab("design");
    }
  }

  function openInspectorFor(id: PanelId) {
    if (id === "typography") setInspectorTab("text");
    else if (id === "layout" || id === "spacing") setInspectorTab("layout");
    else if (id === "shapes") setInspectorTab("shapes");
    else if (id === "responsive") setInspectorTab("device");
    else setInspectorTab("design");
  }

  // Show ONLY the selected section: everything else on the page is hidden and
  // the page cannot be scrolled, so no other section can be seen or reached.
  const cropOk = Boolean(crop);
  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc || !selectedId || !cropOk) return;
    const escape = (id: string) =>
      workspaceDoc.defaultView?.CSS?.escape?.(id) ?? id.replace(/"/g, "");
    const target = `[data-cms-design-section="${escape(selectedId)}"]`;
    const style = workspaceDoc.createElement("style");
    style.setAttribute("data-cms-workspace-isolate", "");
    style.textContent =
      `html,body{overflow:hidden!important;scrollbar-width:none}` +
      `body *{visibility:hidden!important}` +
      `${target},${target} *,[data-cms-design-hover-label]{visibility:visible!important}`;
    workspaceDoc.head.append(style);
    const win = workspaceDoc.defaultView;
    const stop = (event: Event) => event.preventDefault();
    const reset = () => win?.scrollTo(0, 0);
    workspaceDoc.addEventListener("wheel", stop, { passive: false });
    workspaceDoc.addEventListener("touchmove", stop, { passive: false });
    win?.addEventListener("scroll", reset);
    return () => {
      style.remove();
      workspaceDoc.removeEventListener("wheel", stop);
      workspaceDoc.removeEventListener("touchmove", stop);
      win?.removeEventListener("scroll", reset);
    };
  }, [workspaceOpen, workspaceDoc, selectedId, cropOk]);

  // List the headings, text, buttons and photos inside the selected section
  // so they can be picked from the Layers list as well as on the canvas.
  useEffect(() => {
    if (!workspaceOpen || !workspaceDoc || !selectedId) {
      setLayers([]);
      return;
    }
    const escape = (id: string) =>
      workspaceDoc.defaultView?.CSS?.escape?.(id) ?? id.replace(/"/g, "");
    const scan = () => {
      const section = workspaceDoc.querySelector(
        `[data-cms-design-section="${escape(selectedId)}"]`,
      );
      if (!section) {
        setLayers([]);
        return;
      }
      const items: LayerItem[] = Array.from(
        section.querySelectorAll(ELEMENT_SELECTOR),
      )
        .filter((el) => !el.closest("[data-design-shape]"))
        .slice(0, 60)
        .map((el) => ({
          ...describeElement(el as HTMLElement, section),
          text: (el.getAttribute("alt") || el.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 48),
        }));
      setLayers((prev) =>
        JSON.stringify(prev) === JSON.stringify(items) ? prev : items,
      );
    };
    scan();
    // Run again once the page's own scripts have rendered.
    const timer = window.setTimeout(scan, 500);
    return () => window.clearTimeout(timer);
  }, [workspaceOpen, workspaceDoc, selectedId, previewDesign, refs]);

  /* ---- custom section content modal ---- */

  function openCustomEditor(id: string) {
    const custom = customHere.find((section) => section.id === id);
    if (!custom) return;
    setCustomEditId(id);
    setCustomTitle(custom.title);
    setCustomText(custom.text);
    setCustomImage(custom.image ?? "");
  }

  function saveCustomEditor() {
    if (!customEditId) return;
    const next = clone(design);
    const custom = next.customSections.find(
      (section) => section.id === customEditId,
    );
    if (!custom) return;
    custom.title = customTitle.trim().slice(0, 120) || "New section";
    custom.text = customText.trim().slice(0, 1600);
    if (customImage.trim()) custom.image = customImage.trim();
    else delete custom.image;
    commit(next);
    setCustomEditId(null);
  }

  /* ---- panel contents ---- */

  const typographyRoleLabel =
    TYPOGRAPHY_ROLES.find((role) => role.id === typographyRole)?.label ??
    "Text";

  return (
    <div
      className={
        device === "desktop" ? "space-y-4 xl:-mx-10 2xl:-mx-24" : "space-y-4"
      }
    >
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website · Visual design"
          title="Design Builder"
          text="Pick a page above, click a section on the preview, then change how it looks. Save a draft whenever you like — the website only changes when you press Publish."
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-mist px-3 py-1.5 text-xs font-bold text-navy">
            {pageTitle}
          </span>
          <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
            <button
              type="button"
              onClick={() => requestScope("page")}
              aria-pressed={scopeMode === "page"}
              className={`px-4 py-2 ${
                scopeMode === "page"
                  ? "bg-navy text-white"
                  : "bg-white text-navy hover:bg-mist"
              }`}
            >
              This page
            </button>
            <button
              type="button"
              onClick={() => requestScope("site")}
              aria-pressed={scopeMode === "site"}
              className={`px-4 py-2 ${
                scopeMode === "site"
                  ? "bg-navy text-white"
                  : "bg-white text-navy hover:bg-mist"
              }`}
            >
              Every page
            </button>
          </div>

          <span className="text-xs font-bold text-slate">Preview:</span>
          <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
            <button
              type="button"
              onClick={() => setCompare("draft")}
              aria-pressed={compare === "draft"}
              className={`px-4 py-2 ${
                compare === "draft"
                  ? "bg-royal text-white"
                  : "bg-white text-royal hover:bg-mist"
              }`}
            >
              Draft preview
            </button>
            <button
              type="button"
              onClick={() => setCompare("published")}
              aria-pressed={compare === "published"}
              className={`px-4 py-2 ${
                compare === "published"
                  ? "bg-royal text-white"
                  : "bg-white text-royal hover:bg-mist"
              }`}
            >
              Published version
            </button>
          </div>

          <span className="mx-1 hidden h-7 w-px bg-line sm:block" />

          <button
            type="button"
            className={secondaryBtnClass}
            onClick={undo}
            disabled={history.length === 0 || loading}
            title="Undo the last design change"
          >
            ↶ Undo
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={redo}
            disabled={future.length === 0 || loading}
            title="Redo the last undone change"
          >
            ↷ Redo
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => void saveDraft()}
            disabled={loading || saving || compare === "published"}
          >
            {saving ? "Saving…" : "Save draft"}
          </button>
          <button
            type="button"
            className={primaryBtnClass}
            onClick={() => setConfirmPublish(true)}
            disabled={
              loading || saving || publishing || compare === "published"
            }
          >
            {publishing ? "Publishing…" : "Publish"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`rounded-full px-3 py-1 font-bold ${
              dirty ? "bg-gold/20 text-navy" : "bg-mist text-slate"
            }`}
          >
            {dirty
              ? "Unsaved changes — press Save draft to keep them"
              : "All changes saved"}
          </span>
          <span className="text-slate">
            {scopeMode === "site"
              ? "Editing the design shared by every page."
              : `Editing ${pageTitle}.`}
          </span>
          <span className="hidden text-slate lg:inline">
            1. Pick a page · 2. Click a section · 3. Make changes · 4. Save
            draft · 5. Publish when ready
          </span>
          <button
            type="button"
            onClick={() => setConfirmDraftReset(true)}
            disabled={loading || saving}
            className="font-bold text-royal underline disabled:opacity-50"
            title="Throw away draft changes and go back to the published design"
          >
            Reset draft to published design
          </button>
          {compare === "published" ? (
            <span className="font-semibold text-royal">
              Showing the published version. Switch back to Draft preview to
              edit.
            </span>
          ) : null}
        </div>

        {error ? (
          <div className="mt-4">
            <AdminAlert>{error}</AdminAlert>
          </div>
        ) : null}
      </AdminPanel>

      <section
        className={`grid ${device === "desktop" ? "gap-3" : "gap-4"} ${
          device === "desktop"
            ? "xl:grid-cols-[176px_minmax(0,1fr)_288px]"
            : "xl:grid-cols-[220px_minmax(0,1fr)_320px]"
        } ${workspaceOpen ? "hidden" : ""}`}
      >
        {/* ---------- left: sections ---------- */}
        <div className="order-2 space-y-3 xl:order-none">
          <div className="rounded-3xl border border-line bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2 px-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                Sections on this page
              </p>
              <button
                type="button"
                onClick={clearActiveSection}
                className="text-xs font-bold text-royal underline"
              >
                Clear selection
              </button>
            </div>

            <p className="px-2 pt-1 text-[11px] text-slate">
              Step 2 — pick a section here, or click it in the preview.
            </p>
            <div className="mt-2 space-y-1">
              {allIds.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate">
                  No sections found on this page yet. You can add one below.
                </p>
              ) : (
                allIds.map((id) => {
                  const hidden = Boolean(styleOf(effective, id).hidden);
                  const custom = customHere.some(
                    (section) => section.id === id,
                  );
                  const thumbLayout = styleOf(effective, id).layout ?? "full";
                  return (
                    <div
                      key={id}
                      draggable
                      onDragStart={(event) => {
                        setDragId(id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(event) => {
                        if (!dragId) return;
                        event.preventDefault();
                        setOverId(id);
                      }}
                      onDragLeave={() =>
                        setOverId((current) =>
                          current === id ? null : current,
                        )
                      }
                      onDrop={(event) => {
                        event.preventDefault();
                        if (dragId) reorder(dragId, id);
                        setDragId(null);
                        setOverId(null);
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverId(null);
                      }}
                      className={`flex items-center gap-1 rounded-xl border p-1 transition ${
                        overId === id && dragId !== id
                          ? "border-gold bg-gold/10"
                          : selectedId === id
                            ? "border-royal bg-royal/10"
                            : "border-transparent hover:bg-mist"
                      } ${dragId === id ? "opacity-60" : ""}`}
                    >
                      <span
                        aria-hidden
                        className="cursor-grab px-1 text-slate"
                        title="Drag to reorder"
                      >
                        ⋮⋮
                      </span>
                      <span
                        aria-hidden
                        className="flex h-6 w-9 shrink-0 items-stretch gap-px rounded bg-mist p-0.5"
                        title={thumbLayout.replace(/-/g, " ")}
                      >
                        {(LAYOUT_SHAPES[thumbLayout] ?? [100]).map((w, i) => (
                          <span
                            key={i}
                            className="rounded-[2px] bg-royal/70"
                            style={{ flexGrow: w }}
                          />
                        ))}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(id);
                          setShapeId(null);
                          setCompare("draft");
                          setPanel("sections");
                        }}
                        className="min-w-0 flex-1 truncate rounded-lg px-1 py-1 text-left text-xs font-bold text-navy"
                        title={`Edit ${titleOf(id)}`}
                      >
                        {titleOf(id)}
                        {hidden ? (
                          <span className="ml-1 font-semibold text-slate">
                            (hidden)
                          </span>
                        ) : null}
                        {custom ? (
                          <span className="ml-1 font-semibold text-royal">
                            · added
                          </span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(id, -1)}
                        className="rounded px-1 text-xs text-slate hover:bg-white"
                        aria-label={`Move ${titleOf(id)} up`}
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(id, 1)}
                        className="rounded px-1 text-xs text-slate hover:bg-white"
                        aria-label={`Move ${titleOf(id)} down`}
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={addCustomSection}
              className={`mt-3 w-full ${secondaryBtnClass}`}
            >
              + Add a section
            </button>
          </div>
        </div>

        {/* ---------- center: live preview ---------- */}
        <div
          className={`order-1 self-start overflow-hidden rounded-3xl border border-line bg-white shadow-sm xl:sticky xl:top-3 xl:order-none ${
            device === "desktop" ? "flex flex-col" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex overflow-hidden rounded-full border border-line text-sm font-bold">
              {DEVICES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDevice(item)}
                  aria-pressed={device === item}
                  className={`px-4 py-2.5 ${
                    device === item
                      ? "bg-navy text-white"
                      : "bg-white text-navy hover:bg-mist"
                  }`}
                >
                  {DEVICE_LABEL[item]}{" "}
                  <span className="text-[11px] font-semibold opacity-70">
                    {DEVICE_WIDTH[item]}px
                  </span>
                </button>
              ))}
            </div>
            <span className="text-sm font-semibold text-navy">
              Select any section of your website to edit its content and
              appearance.
            </span>
          </div>

          <div
            className={
              device === "desktop"
                ? "flex flex-1 flex-col bg-mist/50 px-1.5 py-1.5"
                : "bg-mist/50 p-3"
            }
          >
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs text-slate">
              <span aria-hidden className="flex gap-1">
                <i className="size-2 rounded-full bg-red-300" />
                <i className="size-2 rounded-full bg-amber-300" />
                <i className="size-2 rounded-full bg-emerald-300" />
              </span>
              <span className="min-w-0 flex-1 truncate">{currentPath}</span>
              <a href={currentPath} target="_blank" rel="noopener noreferrer">
                Open live page ↗
              </a>
            </div>

            {presetPreview ? (
              <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-gold bg-gold/15 px-3 py-2 text-sm text-navy">
                <span>
                  Previewing <strong>“{presetPreview.label}”</strong> — not
                  applied yet.
                </span>
                <button
                  type="button"
                  onClick={() => commit(clone(presetPreview.design))}
                  className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-white hover:bg-royal"
                >
                  Use this look
                </button>
                <button
                  type="button"
                  onClick={() => setPresetPreview(null)}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy ring-1 ring-line hover:bg-mist"
                >
                  Back to my design
                </button>
              </div>
            ) : null}

            {selectedId ? (
              <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-navy px-3 py-2 text-sm text-white">
                <span>
                  Step 3 — Editing: <strong>{titleOf(selectedId)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPanel("sections");
                    setCompare("draft");
                    setElementSel(null);
                    setWorkspaceOpen(true);
                  }}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy hover:bg-mist"
                >
                  Edit section
                </button>
                <button
                  type="button"
                  onClick={clearActiveSection}
                  className="text-xs font-bold text-white/80 underline hover:text-white"
                >
                  Done
                </button>
              </div>
            ) : null}

            <div
              ref={wrapRef}
              className={
                device === "desktop"
                  ? "h-[min(78vh,780px)] min-h-[440px] w-full"
                  : "w-full"
              }
            >
              <div
                className="relative mx-auto overflow-hidden rounded-xl border border-line bg-white"
                style={{
                  height: device === "desktop" ? "100%" : "70vh",
                  width: targetWidth * frameScale,
                }}
              >
                {!frameDoc && !blocked ? (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-white/80 text-sm font-semibold text-slate">
                    Loading the page…
                  </div>
                ) : null}
                {blocked ? (
                  <div className="absolute inset-0 z-10 grid place-items-center bg-white p-6 text-center text-sm text-red-700">
                    This page cannot be shown in the editor. Ask the developer
                    to allow the site to frame itself.
                  </div>
                ) : null}
                <iframe
                  key={`${scope}-${currentPath}-${reloadKey}`}
                  ref={frameRef}
                  src={`${currentPath}?nu-edit=1`}
                  title={`Design preview of ${pageTitle}`}
                  style={{
                    width: targetWidth,
                    height:
                      device === "desktop" && wrapHeight > 0
                        ? `${wrapHeight / frameScale}px`
                        : `calc(70vh / ${frameScale})`,
                    transform: `scale(${frameScale})`,
                    transformOrigin: "top left",
                  }}
                  className="max-w-none border-0 bg-white"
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
            <p className="mt-2 text-center text-xs text-slate">
              {DEVICE_LABEL[device]} preview ({targetWidth}px wide) — the page
              is drawn at this width, like a real{" "}
              {device === "mobile"
                ? "phone"
                : device === "tablet"
                  ? "tablet"
                  : "computer screen"}
              .
            </p>
          </div>
        </div>

        {/* ---------- right: properties ---------- */}
        <div className="order-3 rounded-3xl border border-line bg-white p-4 shadow-sm xl:order-none">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-navy">
              {PANELS.find((item) => item.id === panel)?.label}
            </p>
            {selectedId ? (
              <span className="max-w-[160px] truncate rounded-full bg-mist px-2 py-1 text-[11px] font-bold text-navy">
                {titleOf(selectedId)}
              </span>
            ) : null}
          </div>

          <div
            className="mt-3 flex flex-wrap gap-1.5"
            aria-label="Appearance options"
          >
            {PANELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPanel(item.id)}
                aria-pressed={panel === item.id}
                className={`rounded-full px-2.5 py-1.5 text-[11px] font-bold transition ${
                  panel === item.id
                    ? "bg-navy text-white"
                    : "bg-mist text-navy hover:bg-gold/20"
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </div>

          {compare === "published" ? (
            <div className="mt-3">
              <AdminAlert tone="info">
                You are looking at the published version. Switch to Draft
                preview to edit.
              </AdminAlert>
            </div>
          ) : null}

          <div className="mt-4">
            {panel === "sections" ? (
              <SectionsPanel
                selectedId={selectedId}
                selectedTitle={selectedId ? titleOf(selectedId) : null}
                selectedCustom={Boolean(selectedCustom)}
                hidden={Boolean(selectedStyle?.hidden)}
                onEdit={() => {
                  if (!selectedId) return;
                  if (selectedCustom) openCustomEditor(selectedId);
                  else onEditSection(selectedId);
                }}
                onDuplicate={() => selectedId && duplicateSection(selectedId)}
                onToggleHidden={() =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    hidden: !selectedStyle?.hidden,
                  })
                }
                onReset={() => selectedId && setConfirmSectionReset(selectedId)}
                onDelete={() =>
                  selectedId && setConfirmCustomDelete(selectedId)
                }
                layout={selectedStyle?.layout}
                background={selectedStyle?.background}
                onLayout={(layout) =>
                  selectedId && updateSectionStyle(selectedId, { layout })
                }
                onSpacing={(top, bottom) =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    paddingTop: top,
                    paddingBottom: bottom,
                  })
                }
                onBackground={(color) =>
                  selectedId &&
                  updateSectionStyle(selectedId, { background: color })
                }
                onOpenPanel={setPanel}
              />
            ) : null}

            {panel === "typography" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-line bg-mist/40 p-3">
                  <p className={labelClass}>Quick text styles</p>
                  <p className="text-xs text-slate">
                    One click applies a matching set of fonts everywhere. You
                    can still adjust anything afterwards.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {TYPOGRAPHY_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => previewPreset(preset)}
                        className={`${secondaryBtnClass} justify-center`}
                      >
                        <span
                          className="mr-1"
                          style={{
                            fontFamily: `"${preset.values["main-headings"]?.fontFamily ?? "Inter"}", Arial, sans-serif`,
                          }}
                        >
                          Aa
                        </span>{" "}
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-slate">
                    Tap a style to preview it first — nothing changes until you
                    press “Use this look” above the preview. To change one
                    section only, pick it in the preview and use “This section”
                    below.
                  </p>
                </div>

                <div className="rounded-2xl border border-line bg-mist/40 p-3">
                  <p className={labelClass}>Whole-page looks</p>
                  <p className="text-xs text-slate">
                    A complete look — fonts, text colors and buttons. Your
                    words, photos and links stay exactly as they are.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {DESIGN_PRESETS.map((look) => (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() => previewPreset(look)}
                        className="rounded-xl border border-line bg-white p-2 text-left transition hover:border-gold"
                      >
                        <span
                          className="block text-base font-bold text-navy"
                          style={{
                            fontFamily: `"${look.values["main-headings"]?.fontFamily ?? "Inter"}", Arial, sans-serif`,
                          }}
                        >
                          {look.label}
                        </span>
                        <span className="block text-[11px] leading-snug text-slate">
                          {look.desc}
                        </span>
                        <span className="mt-0.5 block text-[10px] font-bold text-royal">
                          Tap to preview
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <SelectField
                  label="Which text do you want to change?"
                  value={typographyRole}
                  options={TYPOGRAPHY_ROLES.map((role) => ({
                    value: role.id,
                    label: role.label,
                  }))}
                  onChange={(value) =>
                    setTypographyRole(value as TypographyRole)
                  }
                />
                <p className="text-xs text-slate">
                  Editing {typographyRoleLabel.toLowerCase()}.
                </p>
                <div className="flex overflow-hidden rounded-full border border-line text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSectionOverride(false)}
                    aria-pressed={!sectionOverride}
                    className={`flex-1 px-2 py-2 ${
                      !sectionOverride
                        ? "bg-navy text-white"
                        : "bg-white text-navy"
                    }`}
                  >
                    Whole design
                  </button>
                  <button
                    type="button"
                    onClick={() => setSectionOverride(true)}
                    disabled={!selectedId}
                    aria-pressed={sectionOverride}
                    className={`flex-1 px-2 py-2 disabled:opacity-50 ${
                      sectionOverride
                        ? "bg-navy text-white"
                        : "bg-white text-navy"
                    }`}
                  >
                    This section
                  </button>
                </div>

                <SelectField
                  label="Font"
                  value={currentTypography.fontFamily ?? ""}
                  options={[
                    { value: "", label: "Use the site font" },
                    ...FONT_OPTIONS.map((font) => ({
                      value: font,
                      label: font,
                    })),
                  ]}
                  onChange={(value) =>
                    updateTypography(typographyRole, {
                      fontFamily: value || undefined,
                    })
                  }
                />

                <div>
                  <p className={labelClass}>
                    Text size:{" "}
                    {currentTypography.sizes?.desktop ??
                      (
                        {
                          "main-headings": 44,
                          "section-headings": 32,
                          subheadings: 20,
                          paragraphs: 16,
                          buttons: 16,
                          "navigation-links": 14,
                          captions: 12,
                        } as Record<TypographyRole, number>
                      )[typographyRole]}
                    px
                  </p>
                  <input
                    type="range"
                    min={8}
                    max={120}
                    value={
                      currentTypography.sizes?.desktop ??
                      (
                        {
                          "main-headings": 44,
                          "section-headings": 32,
                          subheadings: 20,
                          paragraphs: 16,
                          buttons: 16,
                          "navigation-links": 14,
                          captions: 12,
                        } as Record<TypographyRole, number>
                      )[typographyRole]
                    }
                    onChange={(event) =>
                      updateTypography(typographyRole, {
                        sizes: {
                          ...currentTypography.sizes,
                          desktop: Number(event.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full accent-[#2f54b0]"
                    aria-label="Text size"
                  />
                  <div className="flex justify-between text-[11px] text-slate">
                    <span>Small</span>
                    <span>Large</span>
                  </div>
                  <p className="text-xs text-slate">
                    On phones and tablets, sizes adjust automatically unless you
                    set them under Advanced Settings.
                  </p>
                </div>

                <SelectField
                  label="Bold or regular?"
                  value={
                    currentTypography.weight !== undefined
                      ? String(currentTypography.weight)
                      : ""
                  }
                  options={[
                    { value: "", label: "As on the website now" },
                    { value: "300", label: "Light" },
                    { value: "400", label: "Regular" },
                    { value: "500", label: "Medium" },
                    { value: "600", label: "Semi-bold" },
                    { value: "700", label: "Bold" },
                    { value: "800", label: "Extra bold" },
                  ]}
                  onChange={(value) =>
                    updateTypography(typographyRole, {
                      weight: value ? Number(value) : undefined,
                    })
                  }
                />
                <SelectField
                  label="Align text"
                  value={currentTypography.align ?? ""}
                  options={[
                    { value: "", label: "Default" },
                    { value: "left", label: "Left" },
                    { value: "center", label: "Center" },
                    { value: "right", label: "Right" },
                    { value: "justify", label: "Justified" },
                  ]}
                  onChange={(value) =>
                    updateTypography(typographyRole, {
                      align: value ? (value as Typography["align"]) : undefined,
                    })
                  }
                />
                <ColorField
                  label="Text color"
                  value={currentTypography.color ?? ""}
                  onChange={(value) =>
                    updateTypography(typographyRole, { color: value })
                  }
                />

                <div className="rounded-2xl border border-line bg-mist/40 p-3">
                  <p className={labelClass}>Sample</p>
                  <p
                    className="mt-1"
                    style={{
                      fontFamily: currentTypography.fontFamily
                        ? `"${currentTypography.fontFamily}", Arial, sans-serif`
                        : undefined,
                      fontSize: currentTypography.sizes?.desktop,
                      fontWeight: currentTypography.weight,
                      color: currentTypography.color || undefined,
                      textAlign: currentTypography.align || undefined,
                      lineHeight: currentTypography.lineHeight,
                      letterSpacing: currentTypography.letterSpacing
                        ? `${currentTypography.letterSpacing}px`
                        : undefined,
                      textTransform:
                        currentTypography.transform &&
                        currentTypography.transform !== "none"
                          ? currentTypography.transform
                          : undefined,
                      backgroundColor:
                        currentTypography.background || undefined,
                      border:
                        currentTypography.borderWidth &&
                        currentTypography.borderColor
                          ? `${currentTypography.borderWidth}px solid ${currentTypography.borderColor}`
                          : undefined,
                      borderRadius: currentTypography.radius,
                      padding:
                        currentTypography.paddingX !== undefined ||
                        currentTypography.paddingY !== undefined
                          ? `${currentTypography.paddingY ?? 0}px ${currentTypography.paddingX ?? 0}px`
                          : undefined,
                      display:
                        typographyRole === "buttons"
                          ? "inline-block"
                          : undefined,
                    }}
                  >
                    {typographyRole === "buttons"
                      ? "Apply Now"
                      : typographyRole === "paragraphs" ||
                          typographyRole === "captions"
                        ? "The quick brown fox jumps over the lazy dog."
                        : "Welcome to NU Clark"}
                  </p>
                </div>

                {typographyRole === "buttons" ? (
                  <div>
                    <p className={labelClass}>Button style (this section)</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {BUTTON_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyButtonPreset(preset)}
                          className={`${secondaryBtnClass} justify-center`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-slate">
                      {selectedId
                        ? "Applies to buttons and links in the selected section."
                        : "Select a section in the preview first, then choose a button style."}
                    </p>
                  </div>
                ) : null}

                <details className="rounded-2xl border border-line bg-mist/40 p-3">
                  <summary className="cursor-pointer text-xs font-bold text-navy">
                    Advanced Settings
                  </summary>
                  <div className="mt-3 space-y-4">
                    <NumberField
                      label="Line spacing"
                      value={currentTypography.lineHeight}
                      min={0.8}
                      max={3}
                      step={0.1}
                      onChange={(value) =>
                        updateTypography(typographyRole, { lineHeight: value })
                      }
                    />
                    <NumberField
                      label="Space between letters (px)"
                      value={currentTypography.letterSpacing}
                      min={-5}
                      max={20}
                      step={0.5}
                      onChange={(value) =>
                        updateTypography(typographyRole, {
                          letterSpacing: value,
                        })
                      }
                    />
                    <SelectField
                      label="Text case"
                      value={currentTypography.transform ?? "none"}
                      options={[
                        { value: "none", label: "As written" },
                        { value: "uppercase", label: "UPPERCASE" },
                        { value: "lowercase", label: "lowercase" },
                        { value: "capitalize", label: "Capitalize" },
                      ]}
                      onChange={(value) =>
                        updateTypography(typographyRole, {
                          transform: value as Typography["transform"],
                        })
                      }
                    />
                    <div>
                      <p className={labelClass}>
                        Text size on each device (px)
                      </p>
                      <p className="text-xs text-slate">
                        Leave a size empty to use the size above.
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {DEVICES.map((item) => (
                          <NumberField
                            key={item}
                            label={DEVICE_LABEL[item]}
                            value={currentTypography.sizes?.[item]}
                            min={8}
                            max={120}
                            onChange={(value) =>
                              updateTypography(typographyRole, {
                                sizes: {
                                  ...currentTypography.sizes,
                                  [item]: value,
                                },
                              })
                            }
                          />
                        ))}
                      </div>
                    </div>
                    {typographyRole === "buttons" ? (
                      <>
                        <ColorField
                          label="Button background color"
                          value={currentTypography.background ?? ""}
                          onChange={(value) =>
                            updateTypography(typographyRole, {
                              background: value,
                            })
                          }
                        />
                        <NumberField
                          label="Rounded corners (px)"
                          value={currentTypography.radius}
                          min={0}
                          max={60}
                          onChange={(value) =>
                            updateTypography(typographyRole, { radius: value })
                          }
                        />
                      </>
                    ) : null}
                  </div>
                </details>
              </div>
            ) : null}

            {panel === "layout" ? (
              <LayoutPanel
                style={selectedStyle}
                onLayout={(layout) =>
                  selectedId && updateSectionStyle(selectedId, { layout })
                }
                onNumber={(key, value) =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    [key]: value,
                  } as Partial<SectionStyle>)
                }
                onAlign={(key, value) =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    [key]: value,
                  } as Partial<SectionStyle>)
                }
              />
            ) : null}

            {panel === "shapes" ? (
              <ShapesPanel
                selectedId={selectedId}
                shapes={selectedStyle?.shapes ?? []}
                shape={selectedShape}
                shapeId={shapeId}
                onSelect={setShapeId}
                onAdd={addShape}
                onUpdate={updateShape}
                onDelete={(id) => setConfirmShapeDelete(id)}
              />
            ) : null}

            {panel === "background" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-line bg-mist/40 p-3">
                  <p className={labelClass}>Color presets</p>
                  <p className="text-xs text-slate">
                    One click sets this section&rsquo;s background and text
                    colors together. Pick “Custom” below to adjust colors
                    yourself.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyColorPreset(preset)}
                        className={`${secondaryBtnClass} justify-center gap-2`}
                      >
                        <span
                          aria-hidden
                          className="flex overflow-hidden rounded-full border border-line"
                        >
                          <span
                            className="size-3.5"
                            style={{ backgroundColor: preset.background }}
                          />
                          <span
                            className="size-3.5"
                            style={{ backgroundColor: preset.heading }}
                          />
                        </span>
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-slate">
                    {selectedId
                      ? `Applies to: ${titleOf(selectedId)}`
                      : "Select a section in the preview first."}
                  </p>
                </div>

                <ColorField
                  label="Background color (custom)"
                  value={selectedStyle?.background ?? ""}
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, { background: value })
                  }
                />
                <TextField
                  label="Background image link (optional)"
                  value={selectedStyle?.backgroundImage ?? ""}
                  placeholder="/campus.jpg or https://…"
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, {
                      backgroundImage: value || undefined,
                    })
                  }
                />
                <div>
                  <p className="text-xs text-slate">
                    Or choose a photo from the media library:
                  </p>
                  <div className="mt-2 grid max-h-40 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-line p-2">
                    {media.length === 0 ? (
                      <p className="col-span-full text-xs text-slate">
                        No photos yet.
                      </p>
                    ) : (
                      media.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          title={item.filename}
                          onClick={() =>
                            selectedId &&
                            updateSectionStyle(selectedId, {
                              backgroundImage: item.url,
                            })
                          }
                          className="overflow-hidden rounded-lg border-2 border-line hover:border-gold"
                        >
                          <Image
                            src={item.url}
                            alt={item.filename}
                            width={80}
                            height={60}
                            unoptimized
                            className="h-12 w-full object-cover"
                          />
                        </button>
                      ))
                    )}
                  </div>
                </div>
                {selectedStyle?.backgroundImage ? (
                  <button
                    type="button"
                    className={dangerBtnClass}
                    onClick={() =>
                      selectedId &&
                      updateSectionStyle(selectedId, {
                        backgroundImage: undefined,
                      })
                    }
                  >
                    Remove background image
                  </button>
                ) : null}
              </div>
            ) : null}

            {panel === "spacing" ? (
              <SpacingPanel
                style={selectedStyle}
                onChange={(key, value) =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    [key]: value,
                  } as Partial<SectionStyle>)
                }
                onPreset={(paddingTop, paddingBottom) =>
                  selectedId &&
                  updateSectionStyle(selectedId, {
                    paddingTop,
                    paddingBottom,
                  })
                }
              />
            ) : null}

            {panel === "borders" ? (
              <div className="space-y-4">
                <ColorField
                  label="Border color"
                  value={selectedStyle?.borderColor ?? ""}
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, { borderColor: value })
                  }
                />
                <NumberField
                  label="Border width (px)"
                  value={selectedStyle?.borderWidth}
                  min={0}
                  max={20}
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, { borderWidth: value })
                  }
                />
                <NumberField
                  label="Rounded corners (px)"
                  value={selectedStyle?.radius}
                  min={0}
                  max={120}
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, { radius: value })
                  }
                />
              </div>
            ) : null}

            {panel === "responsive" ? (
              <ResponsivePanel
                device={device}
                onDevice={setDevice}
                role={typographyRole}
                roleLabel={typographyRoleLabel}
                typography={currentTypography}
                override={sectionOverride}
                onOverride={setSectionOverride}
                onSize={(value) =>
                  updateTypography(typographyRole, {
                    sizes: { ...currentTypography.sizes, [device]: value },
                  })
                }
                responsive={selectedStyle?.responsive?.[device]}
                onResponsive={updateResponsive}
                onClear={clearResponsive}
              />
            ) : null}
          </div>
        </div>
      </section>

      {/* ---------- focused section workspace (Figma-style) ---------- */}
      {workspaceOpen ? (
        <div
          className="fixed inset-0 z-[90] flex flex-col bg-mist"
          role="dialog"
          aria-modal="true"
          aria-label={`Editing ${selectedId ? titleOf(selectedId) : "section"}`}
        >
          {/* top bar */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-white px-3 py-2">
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={closeWorkspace}
            >
              ← Back to website
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-royal">
                Section editor · {pageTitle}
              </p>
              <p className="truncate text-sm font-extrabold text-navy">
                {selectedId ? titleOf(selectedId) : "No section selected"}
                {elementSel ? (
                  <span className="font-semibold text-slate">
                    {" "}
                    › {elementSel.label}
                  </span>
                ) : null}
              </p>
            </div>

            <div className="flex items-center gap-2 lg:mx-auto">
              <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
                {DEVICES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDevice(item)}
                    aria-pressed={device === item}
                    title={`${DEVICE_LABEL[item]} · ${DEVICE_WIDTH[item]}px`}
                    className={`px-3 py-1.5 ${
                      device === item
                        ? "bg-navy text-white"
                        : "bg-white text-navy hover:bg-mist"
                    }`}
                  >
                    {DEVICE_LABEL[item]}
                  </button>
                ))}
              </div>
              <div className="flex items-center overflow-hidden rounded-full border border-line text-xs font-bold">
                <button
                  type="button"
                  className="px-2.5 py-1.5 text-navy hover:bg-mist"
                  onClick={() => zoomBy(-1)}
                  aria-label="Zoom out"
                >
                  −
                </button>
                <select
                  aria-label="Zoom"
                  value={zoom === "fit" ? "fit" : String(zoom)}
                  onChange={(event) =>
                    setZoom(
                      event.target.value === "fit"
                        ? "fit"
                        : Number(event.target.value),
                    )
                  }
                  className="border-x border-line bg-white px-2 py-1.5 text-xs font-bold text-navy"
                >
                  <option value="fit">
                    Fit ({Math.round(cropScale * 100)}%)
                  </option>
                  {ZOOM_STEPS.map((step) => (
                    <option key={step} value={step}>
                      {step}%
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="px-2.5 py-1.5 text-navy hover:bg-mist"
                  onClick={() => zoomBy(1)}
                  aria-label="Zoom in"
                >
                  +
                </button>
              </div>
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span
                className={`hidden rounded-full px-3 py-1 text-xs font-bold sm:inline ${
                  dirty ? "bg-gold/20 text-navy" : "bg-mist text-slate"
                }`}
              >
                {dirty ? "Unsaved changes" : "All changes saved"}
              </span>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={undo}
                disabled={history.length === 0 || loading}
                title="Undo (Ctrl+Z)"
              >
                ↶
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={redo}
                disabled={future.length === 0 || loading}
                title="Redo (Ctrl+Shift+Z)"
              >
                ↷
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => void saveDraft()}
                disabled={loading || saving}
              >
                {saving ? "Saving…" : "Save Draft"}
              </button>
              <button
                type="button"
                className={primaryBtnClass}
                onClick={() => setConfirmPublish(true)}
                disabled={loading || saving || publishing}
              >
                {publishing ? "Publishing…" : "Publish"}
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={closeWorkspace}
                aria-label="Close section editor"
                title="Close (changes stay in the editor)"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[230px_minmax(0,1fr)_340px] lg:grid-rows-1">
            {/* left: sections + layers */}
            <aside className="hidden min-h-0 flex-col border-r border-line bg-white lg:flex">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
                  Sections
                </p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => stepSection(-1)}
                    disabled={!selectedId || allIds.indexOf(selectedId) <= 0}
                    aria-label="Previous section"
                    className="rounded-md px-2 py-0.5 text-sm font-bold text-navy hover:bg-mist disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSection(1)}
                    disabled={
                      !selectedId ||
                      allIds.indexOf(selectedId) >= allIds.length - 1
                    }
                    aria-label="Next section"
                    className="rounded-md px-2 py-0.5 text-sm font-bold text-navy hover:bg-mist disabled:opacity-30"
                  >
                    ↓
                  </button>
                </div>
              </div>
              <ul className="max-h-[38%] shrink-0 space-y-0.5 overflow-y-auto p-2">
                {allIds.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => switchSection(id)}
                      aria-current={id === selectedId ? "true" : undefined}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold ${
                        id === selectedId
                          ? "bg-navy text-white"
                          : "text-navy hover:bg-mist"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {titleOf(id)}
                      </span>
                      {styleOf(effective, id).hidden ? (
                        <span className="text-[10px] opacity-70">hidden</span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>

              <div className="border-y border-line px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
                  Layers in this section
                </p>
              </div>
              <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
                {layers.length === 0 ? (
                  <li className="px-2 py-1 text-xs text-slate">
                    Nothing to pick yet.
                  </li>
                ) : (
                  layers.map((layer) => {
                    const active =
                      elementSel?.tag === layer.tag &&
                      elementSel.index === layer.index;
                    return (
                      <li key={`${layer.tag}-${layer.index}`}>
                        <button
                          type="button"
                          onClick={() => selectLayer(layer)}
                          aria-current={active ? "true" : undefined}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${
                            active
                              ? "bg-royal/10 font-bold text-royal"
                              : "font-medium text-navy hover:bg-mist"
                          }`}
                        >
                          <span
                            aria-hidden
                            className="grid size-5 shrink-0 place-items-center rounded bg-mist text-[10px] font-extrabold text-royal"
                          >
                            {LAYER_ICON[layer.kind]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">
                              {layer.text || layer.label}
                            </span>
                            <span className="block text-[10px] font-normal text-slate">
                              {layer.label}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </aside>

            {/* centre: canvas showing only this section */}
            <div className="relative min-h-0 overflow-hidden">
              {!workspaceDoc && !workspaceBlocked ? (
                <div className="absolute inset-0 z-20 grid place-items-center bg-mist/90 text-sm font-semibold text-slate">
                  Loading the page…
                </div>
              ) : null}
              {workspaceBlocked ? (
                <div className="absolute inset-0 z-20 grid place-items-center bg-white p-6 text-center text-sm text-red-700">
                  This page cannot be shown in the editor.
                </div>
              ) : null}
              {sectionMissing ? (
                <div className="absolute inset-x-0 top-3 z-20 mx-auto w-fit max-w-[92%] rounded-xl border border-gold bg-white px-4 py-2 text-center text-xs font-semibold text-navy shadow">
                  {selectedStyle?.hidden ? (
                    <>
                      This section is hidden on the website.{" "}
                      <button
                        type="button"
                        className="font-bold text-royal underline"
                        onClick={() =>
                          selectedId &&
                          updateSectionStyle(selectedId, { hidden: false })
                        }
                      >
                        Show it
                      </button>
                    </>
                  ) : (
                    "This section could not be found on the page preview, so the whole page is shown."
                  )}
                </div>
              ) : null}

              <div
                ref={workspaceWrapRef}
                className="absolute inset-0 overflow-auto"
                style={{
                  backgroundColor: "#e8ebf3",
                  backgroundImage:
                    "radial-gradient(#c3c9dc 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              >
                <div className="flex min-h-full min-w-full flex-col items-center justify-center gap-2 p-8">
                  <p className="text-[11px] font-bold text-slate">
                    {selectedId ? titleOf(selectedId) : "Page"}
                    {crop
                      ? ` · ${Math.round(crop.w)} × ${Math.round(crop.h)}`
                      : ` · ${targetWidth}px`}
                  </p>
                  <div
                    className="relative shrink-0 overflow-hidden bg-white shadow-[0_10px_40px_rgba(31,47,122,0.22)] ring-1 ring-black/10"
                    style={
                      crop
                        ? {
                            width: crop.w * cropScale,
                            height: crop.h * cropScale,
                          }
                        : {
                            width: targetWidth * workspaceScale,
                            height:
                              workspaceWrapHeight > 0
                                ? Math.max(200, workspaceWrapHeight - 80)
                                : "60vh",
                          }
                    }
                  >
                    <iframe
                      key={`workspace-${scope}-${currentPath}-${reloadKey}`}
                      ref={workspaceFrameRef}
                      src={`${currentPath}?nu-edit=1`}
                      title={`Section preview of ${pageTitle}`}
                      style={{
                        width: targetWidth,
                        height: crop
                          ? crop.y + crop.h
                          : workspaceWrapHeight > 0
                            ? `${Math.max(200, workspaceWrapHeight - 80) / workspaceScale}px`
                            : `calc(60vh / ${workspaceScale})`,
                        transform: `scale(${crop ? cropScale : workspaceScale})`,
                        transformOrigin: "top left",
                        position: crop ? "absolute" : "relative",
                        left: crop ? -crop.x * cropScale : undefined,
                        top: crop ? -crop.y * cropScale : undefined,
                      }}
                      className="block max-w-none border-0 bg-white"
                      onLoad={() => {
                        let doc: Document | null = null;
                        try {
                          doc =
                            workspaceFrameRef.current?.contentDocument ?? null;
                        } catch {
                          doc = null;
                        }
                        setWorkspaceDoc(doc);
                        setWorkspaceBlocked(!doc);
                      }}
                    />
                  </div>
                </div>
              </div>

              <p className="pointer-events-none absolute bottom-2 left-1/2 z-10 max-w-[92%] -translate-x-1/2 truncate rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate shadow">
                {elementSel
                  ? `${elementSel.label} selected · click the section background to go back`
                  : "Click a heading, paragraph, button or photo to edit it · Esc to close"}
              </p>
            </div>

            {/* right: inspector */}
            <aside className="flex min-h-0 flex-col border-t border-line bg-white lg:border-l lg:border-t-0">
              <div
                role="tablist"
                aria-label="Design tools"
                className="grid shrink-0 grid-cols-5 border-b border-line"
              >
                {INSPECTOR_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={inspectorTab === tab.id}
                    onClick={() => setInspectorTab(tab.id)}
                    className={`flex flex-col items-center gap-0.5 border-b-2 px-1 py-2 text-[10px] font-bold ${
                      inspectorTab === tab.id
                        ? "border-gold bg-mist text-navy"
                        : "border-transparent text-slate hover:bg-mist/60 hover:text-navy"
                    }`}
                  >
                    <span aria-hidden className="text-sm leading-none">
                      {tab.icon}
                    </span>
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                {!selectedId ? (
                  <p className="rounded-2xl border border-line bg-mist/40 p-3 text-sm text-slate">
                    Pick a section on the left to start designing it.
                  </p>
                ) : null}

                {elementSel ? (
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-royal/30 bg-royal/5 p-3">
                    <p className="text-sm font-bold text-navy">
                      {elementSel.label}
                      <span className="block text-[11px] font-normal text-slate">
                        in {selectedId ? titleOf(selectedId) : "section"}
                      </span>
                    </p>
                    <button
                      type="button"
                      className="text-xs font-bold text-royal underline"
                      onClick={() => {
                        setElementSel(null);
                        setInspectorTab("design");
                      }}
                    >
                      Whole section
                    </button>
                  </div>
                ) : null}

                {selectedId && inspectorTab === "design" ? (
                  <>
                    {elementSel?.kind === "image" ? (
                      <PropertyBlock title="Photo">
                        <p className="text-xs text-slate">
                          Photos are replaced in Edit Content. The section’s own
                          background photo is under Background below.
                        </p>
                        <button
                          type="button"
                          className={`w-full ${secondaryBtnClass}`}
                          onClick={() => onEditSection(selectedId)}
                        >
                          Replace photo in Edit Content
                        </button>
                      </PropertyBlock>
                    ) : null}

                    {!elementSel ? (
                      <SectionsPanel
                        selectedId={selectedId}
                        selectedTitle={titleOf(selectedId)}
                        selectedCustom={Boolean(selectedCustom)}
                        hidden={Boolean(selectedStyle?.hidden)}
                        onEdit={() => {
                          if (selectedCustom) openCustomEditor(selectedId);
                          else onEditSection(selectedId);
                        }}
                        onDuplicate={() => duplicateSection(selectedId)}
                        onToggleHidden={() =>
                          updateSectionStyle(selectedId, {
                            hidden: !selectedStyle?.hidden,
                          })
                        }
                        onReset={() => setConfirmSectionReset(selectedId)}
                        onDelete={() => setConfirmCustomDelete(selectedId)}
                        layout={selectedStyle?.layout}
                        background={selectedStyle?.background}
                        onLayout={(layout) =>
                          updateSectionStyle(selectedId, { layout })
                        }
                        onSpacing={(top, bottom) =>
                          updateSectionStyle(selectedId, {
                            paddingTop: top,
                            paddingBottom: bottom,
                          })
                        }
                        onBackground={(color) =>
                          updateSectionStyle(selectedId, { background: color })
                        }
                        onOpenPanel={openInspectorFor}
                      />
                    ) : null}

                    <PropertyBlock title="Background">
                      <div className="grid grid-cols-2 gap-2">
                        {COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyColorPreset(preset)}
                            className={`${secondaryBtnClass} justify-center gap-2`}
                          >
                            <span
                              aria-hidden
                              className="flex overflow-hidden rounded-full border border-line"
                            >
                              <span
                                className="size-3.5"
                                style={{ backgroundColor: preset.background }}
                              />
                              <span
                                className="size-3.5"
                                style={{ backgroundColor: preset.heading }}
                              />
                            </span>
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <ColorField
                        label="Background color"
                        value={selectedStyle?.background ?? ""}
                        onChange={(value) =>
                          updateSectionStyle(selectedId, { background: value })
                        }
                      />
                      <TextField
                        label="Background image link"
                        value={selectedStyle?.backgroundImage ?? ""}
                        placeholder="/campus.jpg or https://…"
                        onChange={(value) =>
                          updateSectionStyle(selectedId, {
                            backgroundImage: value || undefined,
                          })
                        }
                      />
                      <div className="grid max-h-40 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-line bg-white p-2">
                        {media.length === 0 ? (
                          <p className="col-span-full text-xs text-slate">
                            No photos yet.
                          </p>
                        ) : (
                          media.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              title={item.filename}
                              onClick={() =>
                                updateSectionStyle(selectedId, {
                                  backgroundImage: item.url,
                                })
                              }
                              className="overflow-hidden rounded-lg border-2 border-line hover:border-gold"
                            >
                              <Image
                                src={item.url}
                                alt={item.filename}
                                width={80}
                                height={60}
                                unoptimized
                                className="h-12 w-full object-cover"
                              />
                            </button>
                          ))
                        )}
                      </div>
                    </PropertyBlock>

                    <PropertyBlock title="Borders & corners">
                      <ColorField
                        label="Border color"
                        value={selectedStyle?.borderColor ?? ""}
                        onChange={(value) =>
                          updateSectionStyle(selectedId, { borderColor: value })
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <NumberField
                          label="Border (px)"
                          value={selectedStyle?.borderWidth}
                          min={0}
                          max={20}
                          onChange={(value) =>
                            updateSectionStyle(selectedId, {
                              borderWidth: value,
                            })
                          }
                        />
                        <NumberField
                          label="Corners (px)"
                          value={selectedStyle?.radius}
                          min={0}
                          max={120}
                          onChange={(value) =>
                            updateSectionStyle(selectedId, { radius: value })
                          }
                        />
                      </div>
                    </PropertyBlock>
                  </>
                ) : null}

                {selectedId && inspectorTab === "layout" ? (
                  <>
                    <PropertyBlock title="Layout">
                      <LayoutPanel
                        style={selectedStyle}
                        onLayout={(layout) =>
                          updateSectionStyle(selectedId, { layout })
                        }
                        onNumber={(key, value) =>
                          updateSectionStyle(selectedId, {
                            [key]: value,
                          } as Partial<SectionStyle>)
                        }
                        onAlign={(key, value) =>
                          updateSectionStyle(selectedId, {
                            [key]: value,
                          } as Partial<SectionStyle>)
                        }
                      />
                    </PropertyBlock>
                    <PropertyBlock title="Spacing">
                      <SpacingPanel
                        style={selectedStyle}
                        onChange={(key, value) =>
                          updateSectionStyle(selectedId, {
                            [key]: value,
                          } as Partial<SectionStyle>)
                        }
                        onPreset={(paddingTop, paddingBottom) =>
                          updateSectionStyle(selectedId, {
                            paddingTop,
                            paddingBottom,
                          })
                        }
                      />
                    </PropertyBlock>
                  </>
                ) : null}

                {selectedId && inspectorTab === "text" ? (
                  <PropertyBlock
                    title={
                      elementSel?.role
                        ? `Text · ${elementSel.label}`
                        : "Fonts & text"
                    }
                  >
                    {!elementSel ? (
                      <p className="text-xs text-slate">
                        Tip: click a heading, paragraph or button in the canvas
                        (or pick it under Layers) to style it.
                      </p>
                    ) : null}
                    <div className="flex overflow-hidden rounded-full border border-line text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setSectionOverride(true)}
                        aria-pressed={sectionOverride}
                        className={`flex-1 px-2 py-2 ${
                          sectionOverride
                            ? "bg-navy text-white"
                            : "bg-white text-navy"
                        }`}
                      >
                        This section
                      </button>
                      <button
                        type="button"
                        onClick={() => setSectionOverride(false)}
                        aria-pressed={!sectionOverride}
                        className={`flex-1 px-2 py-2 ${
                          !sectionOverride
                            ? "bg-navy text-white"
                            : "bg-white text-navy"
                        }`}
                      >
                        Whole design
                      </button>
                    </div>
                    <SelectField
                      label="Which text"
                      value={typographyRole}
                      options={TYPOGRAPHY_ROLES.map((role) => ({
                        value: role.id,
                        label: role.label,
                      }))}
                      onChange={(value) =>
                        setTypographyRole(value as TypographyRole)
                      }
                    />
                    <SelectField
                      label="Font"
                      value={currentTypography.fontFamily ?? ""}
                      options={[
                        { value: "", label: "Use the site font" },
                        ...FONT_OPTIONS.map((font) => ({
                          value: font,
                          label: font,
                        })),
                      ]}
                      onChange={(value) =>
                        updateTypography(typographyRole, {
                          fontFamily: value || undefined,
                        })
                      }
                    />
                    <div>
                      <p className={labelClass}>
                        Size ({DEVICE_LABEL[device].toLowerCase()}):{" "}
                        {currentTypography.sizes?.[device] ??
                          currentTypography.sizes?.desktop ??
                          16}
                        px
                      </p>
                      <input
                        type="range"
                        min={8}
                        max={120}
                        value={
                          currentTypography.sizes?.[device] ??
                          currentTypography.sizes?.desktop ??
                          16
                        }
                        onChange={(event) =>
                          updateTypography(typographyRole, {
                            sizes: {
                              ...currentTypography.sizes,
                              [device]: Number(event.target.value),
                            },
                          })
                        }
                        className="mt-1 w-full accent-[#2f54b0]"
                        aria-label="Text size"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <SelectField
                        label="Weight"
                        value={
                          currentTypography.weight !== undefined
                            ? String(currentTypography.weight)
                            : ""
                        }
                        options={[
                          { value: "", label: "As now" },
                          { value: "300", label: "Light" },
                          { value: "400", label: "Regular" },
                          { value: "500", label: "Medium" },
                          { value: "600", label: "Semi-bold" },
                          { value: "700", label: "Bold" },
                          { value: "800", label: "Extra bold" },
                        ]}
                        onChange={(value) =>
                          updateTypography(typographyRole, {
                            weight: value ? Number(value) : undefined,
                          })
                        }
                      />
                      <SelectField
                        label="Align"
                        value={currentTypography.align ?? ""}
                        options={[
                          { value: "", label: "Default" },
                          { value: "left", label: "Left" },
                          { value: "center", label: "Center" },
                          { value: "right", label: "Right" },
                          { value: "justify", label: "Justify" },
                        ]}
                        onChange={(value) =>
                          updateTypography(typographyRole, {
                            align: value
                              ? (value as Typography["align"])
                              : undefined,
                          })
                        }
                      />
                      <NumberField
                        label="Line height"
                        value={currentTypography.lineHeight}
                        min={0.8}
                        max={3}
                        step={0.1}
                        onChange={(value) =>
                          updateTypography(typographyRole, {
                            lineHeight: value,
                          })
                        }
                      />
                      <NumberField
                        label="Letter space"
                        value={currentTypography.letterSpacing}
                        min={-5}
                        max={20}
                        step={0.5}
                        onChange={(value) =>
                          updateTypography(typographyRole, {
                            letterSpacing: value,
                          })
                        }
                      />
                    </div>
                    <SelectField
                      label="Letter case"
                      value={currentTypography.transform ?? ""}
                      options={[
                        { value: "", label: "As written" },
                        { value: "uppercase", label: "UPPERCASE" },
                        { value: "lowercase", label: "lowercase" },
                        { value: "capitalize", label: "Capitalize Each Word" },
                      ]}
                      onChange={(value) =>
                        updateTypography(typographyRole, {
                          transform: value
                            ? (value as Typography["transform"])
                            : undefined,
                        })
                      }
                    />
                    <ColorField
                      label="Text color"
                      value={currentTypography.color ?? ""}
                      onChange={(value) =>
                        updateTypography(typographyRole, { color: value })
                      }
                    />
                    {typographyRole === "buttons" ||
                    typographyRole === "navigation-links" ? (
                      <div>
                        <p className={labelClass}>
                          Button style (this section)
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {BUTTON_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => applyButtonPreset(preset)}
                              className={`${secondaryBtnClass} justify-center`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </PropertyBlock>
                ) : null}

                {selectedId && inspectorTab === "shapes" ? (
                  <PropertyBlock title="Decorative shapes">
                    <ShapesPanel
                      selectedId={selectedId}
                      shapes={selectedStyle?.shapes ?? []}
                      shape={selectedShape}
                      shapeId={shapeId}
                      onSelect={setShapeId}
                      onAdd={addShape}
                      onUpdate={updateShape}
                      onDelete={(id) => setConfirmShapeDelete(id)}
                    />
                  </PropertyBlock>
                ) : null}

                {selectedId && inspectorTab === "device" ? (
                  <PropertyBlock title="Phone / tablet layout">
                    <ResponsivePanel
                      device={device}
                      onDevice={setDevice}
                      role={typographyRole}
                      roleLabel={typographyRoleLabel}
                      typography={currentTypography}
                      override={sectionOverride}
                      onOverride={setSectionOverride}
                      onSize={(value) =>
                        updateTypography(typographyRole, {
                          sizes: {
                            ...currentTypography.sizes,
                            [device]: value,
                          },
                        })
                      }
                      responsive={selectedStyle?.responsive?.[device]}
                      onResponsive={updateResponsive}
                      onClear={clearResponsive}
                    />
                  </PropertyBlock>
                ) : null}
              </div>
            </aside>
          </div>
        </div>
      ) : null}

      {/* ---------- dialogs ---------- */}

      <ConfirmDialog
        open={confirmPublish}
        title="Publish Changes"
        itemName={scopeMode === "site" ? "Every page" : pageTitle}
        message="Publishing will make your design changes visible on the public website right away. Unsaved changes are saved to the draft first. Are you sure you want to publish?"
        confirmLabel="Publish now"
        cancelLabel="Not yet"
        tone="default"
        busy={publishing}
        onCancel={() => setConfirmPublish(false)}
        onConfirm={() => {
          setConfirmPublish(false);
          void publish();
        }}
      />

      <ConfirmDialog
        open={pendingScope !== null}
        title="Unsaved Design Changes"
        message="You have design changes that are not saved. Switch without saving?"
        itemName={pendingScope === "site" ? "Every page" : "This page"}
        confirmLabel="Switch without saving"
        cancelLabel="Keep editing"
        tone="default"
        onCancel={() => setPendingScope(null)}
        onConfirm={() => {
          if (pendingScope) setScopeMode(pendingScope);
          setPendingScope(null);
        }}
      />

      <ConfirmDialog
        open={confirmCustomDelete !== null}
        title="Delete This Section"
        itemName={
          confirmCustomDelete ? titleOf(confirmCustomDelete) : undefined
        }
        message="Remove this added section and its text from this design? Sections that came with the website are never deleted."
        onCancel={() => setConfirmCustomDelete(null)}
        onConfirm={() => {
          if (confirmCustomDelete) deleteCustomSection(confirmCustomDelete);
        }}
      />

      <ConfirmDialog
        open={confirmSectionReset !== null}
        title="Reset Section Design"
        itemName={
          confirmSectionReset ? titleOf(confirmSectionReset) : undefined
        }
        message="Remove the design changes for this section only? Its words and photos will not be touched."
        confirmLabel="Reset this section"
        cancelLabel="Cancel"
        tone="default"
        onCancel={() => setConfirmSectionReset(null)}
        onConfirm={() => {
          if (confirmSectionReset) resetSectionStyle(confirmSectionReset);
        }}
      />

      <ConfirmDialog
        open={confirmDraftReset}
        title="Reset Draft"
        message="Throw away all unsaved design changes and start from the published version?"
        confirmLabel="Reset draft"
        cancelLabel="Keep editing"
        tone="default"
        busy={saving}
        onCancel={() => setConfirmDraftReset(false)}
        onConfirm={() => void resetDraft()}
      />

      <ConfirmDialog
        open={confirmShapeDelete !== null}
        title="Remove Shape"
        itemName={confirmShapeDelete ?? undefined}
        message="Remove this decoration from the section?"
        onCancel={() => setConfirmShapeDelete(null)}
        onConfirm={() => {
          if (confirmShapeDelete) deleteShape(confirmShapeDelete);
        }}
      />

      {customEditId ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit section text"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCustomEditId(null);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-royal">
              Added section
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-navy">
              Edit section text
            </h3>
            <div className="mt-5 space-y-4">
              <TextField
                label="Heading"
                value={customTitle}
                onChange={setCustomTitle}
              />
              <label className={labelClass}>
                Paragraph
                <textarea
                  className={`${fieldClass} mt-1 min-h-32`}
                  value={customText}
                  maxLength={1600}
                  onChange={(event) => setCustomText(event.target.value)}
                />
              </label>
              <TextField
                label="Image address (optional)"
                value={customImage}
                placeholder="/campus.jpg or https://…"
                onChange={setCustomImage}
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => setCustomEditId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={primaryBtnClass}
                onClick={saveCustomEditor}
              >
                Save text
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small property controls                                                    */
/* -------------------------------------------------------------------------- */

function PropertyBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-mist/40 p-3">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
        {title}
      </p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  help,
  onChange,
}: {
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
  help?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={`${fieldClass} mt-1`}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value ?? ""}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          if (Number.isFinite(parsed))
            onChange(Math.min(max, Math.max(min, parsed)));
        }}
      />
      {help ? (
        <span className="mt-1 block text-xs font-normal text-slate">
          {help}
        </span>
      ) : null}
    </label>
  );
}

function TextField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={`${fieldClass} mt-1`}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className={labelClass}>{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"}
          onChange={(event) => onChange(event.target.value)}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-1"
        />
        <input
          className={fieldClass}
          type="text"
          value={value}
          placeholder="#2f54b0"
          maxLength={9}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  help,
  onChange,
}: {
  label: string;
  value: T | "";
  options: { value: T | ""; label: string }[];
  help?: string;
  onChange: (value: T | "") => void;
}) {
  return (
    <label className={labelClass}>
      {label}
      <select
        className={`${fieldClass} mt-1`}
        value={value}
        onChange={(event) => onChange(event.target.value as T | "")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {help ? (
        <span className="mt-1 block text-xs font-normal text-slate">
          {help}
        </span>
      ) : null}
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Panels                                                                     */
/* -------------------------------------------------------------------------- */

function SectionsPanel({
  selectedId,
  selectedTitle,
  selectedCustom,
  hidden,
  onEdit,
  onDuplicate,
  onToggleHidden,
  onReset,
  onDelete,
  layout,
  background,
  onLayout,
  onSpacing,
  onBackground,
  onOpenPanel,
}: {
  selectedId: string | null;
  selectedTitle: string | null;
  selectedCustom: boolean;
  hidden: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onToggleHidden: () => void;
  onReset: () => void;
  onDelete: () => void;
  layout?: LayoutId;
  background?: string;
  onLayout: (layout: LayoutId) => void;
  onSpacing: (top: number, bottom: number) => void;
  onBackground: (color: string) => void;
  onOpenPanel: (panel: PanelId) => void;
}) {
  const kind =
    selectedId && /hero/i.test(selectedId)
      ? "hero"
      : selectedId && /school|program|card|portal/i.test(selectedId)
        ? "cards"
        : null;
  const quickLayouts: { id: LayoutId; label: string }[] = [
    { id: "full", label: "Full width" },
    { id: "image-left", label: "Image left" },
    { id: "image-right", label: "Image right" },
    { id: "two-column", label: "Two columns" },
    { id: "centered", label: "Centered" },
  ];
  if (!selectedId) {
    return (
      <AdminAlert tone="info">
        Click a section in the list or in the preview to choose it.
      </AdminAlert>
    );
  }
  return (
    <div className="space-y-2">
      <p className="rounded-xl bg-mist px-3 py-2 text-sm font-bold text-navy">
        {selectedTitle}
      </p>
      <button
        type="button"
        className={`w-full ${secondaryBtnClass}`}
        onClick={onEdit}
      >
        ✎ Edit content (words &amp; photos)
      </button>

      {kind === "hero" ? (
        <p className="text-xs leading-relaxed text-slate">
          This is the top banner. Edit content changes the heading, description,
          buttons and photo. The quick looks below change how it appears.
        </p>
      ) : null}
      {kind === "cards" ? (
        <p className="text-xs leading-relaxed text-slate">
          These are cards. Edit content changes the card words and photos. The
          quick looks below change columns and spacing.
        </p>
      ) : null}

      <div className="rounded-2xl border border-line bg-mist/40 p-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
          Quick layout
        </p>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {quickLayouts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLayout(item.id)}
              aria-pressed={layout === item.id}
              title={item.label}
              className={`rounded-lg border p-1.5 transition ${
                layout === item.id
                  ? "border-royal bg-royal/10"
                  : "border-line bg-white hover:border-gold"
              }`}
            >
              <span className="flex h-5 items-stretch gap-px rounded bg-mist p-0.5">
                {(LAYOUT_SHAPES[item.id] ?? [100]).map((w, i) => (
                  <span
                    key={i}
                    className="rounded-[2px] bg-royal/70"
                    style={{ flexGrow: w }}
                  />
                ))}
              </span>
              <span className="mt-1 block text-center text-[9px] font-bold leading-tight text-navy">
                {item.label}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
          Spacing (room inside the section)
        </p>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {[
            { label: "Small", top: 32, bottom: 32 },
            { label: "Medium", top: 64, bottom: 64 },
            { label: "Large", top: 112, bottom: 112 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSpacing(preset.top, preset.bottom)}
              className="rounded-lg border border-line bg-white px-2 py-1.5 text-[11px] font-bold text-navy transition hover:border-gold"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
          Background color
        </p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {["#ffffff", "#f8fafc", "#f3f4f6", "#1f2f7a", "#111827"].map(
            (color) => (
              <button
                key={color}
                type="button"
                onClick={() => onBackground(color)}
                aria-label={`Background ${color}`}
                title={color}
                className={`size-8 rounded-full border border-line transition ${
                  background?.toLowerCase() === color
                    ? "ring-2 ring-gold ring-offset-1"
                    : "hover:ring-2 hover:ring-royal/40"
                }`}
                style={{ backgroundColor: color }}
              />
            ),
          )}
          <button
            type="button"
            onClick={() => onOpenPanel("background")}
            className="rounded-full bg-white px-2.5 py-1.5 text-[11px] font-bold text-royal ring-1 ring-line hover:bg-mist"
          >
            More colors &amp; photos…
          </button>
        </div>

        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-royal">
          More appearance options
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {(
            [
              ["typography", "Fonts & Text"],
              ["background", "Photo backgrounds"],
              ["shapes", "Decorative shapes"],
              ["responsive", "Phone / tablet layout"],
            ] as [PanelId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpenPanel(id)}
              className="rounded-full bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy ring-1 ring-line hover:bg-mist"
            >
              {label} →
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className={`w-full ${secondaryBtnClass}`}
        onClick={onDuplicate}
      >
        ⧉ Copy section
      </button>
      <button
        type="button"
        className={`w-full ${secondaryBtnClass}`}
        onClick={onToggleHidden}
      >
        {hidden ? "◉ Show this section" : "◌ Hide this section"}
      </button>
      <button
        type="button"
        className={`w-full ${secondaryBtnClass}`}
        onClick={onReset}
      >
        ↺ Remove this section’s design changes
      </button>
      {selectedCustom ? (
        <button
          type="button"
          className={`w-full ${dangerBtnClass}`}
          onClick={onDelete}
        >
          Delete this added section
        </button>
      ) : null}
      <p className="text-xs leading-relaxed text-slate">
        Drag a section in the left list to change its order, or use the arrows.
        Words and photos are never deleted by design changes.
      </p>
    </div>
  );
}

function LayoutPanel({
  style,
  onLayout,
  onNumber,
  onAlign,
}: {
  style?: SectionStyle;
  onLayout: (layout: LayoutId) => void;
  onNumber: (key: SectionNumberKey, value: number) => void;
  onAlign: (
    key: "contentAlign" | "verticalAlign",
    value: "start" | "center" | "end",
  ) => void;
}) {
  if (!style) {
    return (
      <AdminAlert tone="info">
        Select a section to change its layout.
      </AdminAlert>
    );
  }
  return (
    <div className="space-y-4">
      <PropertyBlock title="Section Layout — pick a layout">
        <div className="grid grid-cols-2 gap-2">
          {LAYOUTS.map((layout) => (
            <button
              key={layout.id}
              type="button"
              onClick={() => onLayout(layout.id)}
              aria-pressed={style.layout === layout.id}
              className={`rounded-xl border p-2 text-left text-[11px] font-bold transition ${
                style.layout === layout.id
                  ? "border-royal bg-royal/10 text-royal"
                  : "border-line bg-white text-navy hover:border-gold"
              }`}
            >
              <span className="flex h-8 w-full items-stretch gap-1 rounded-lg bg-mist p-1">
                {LAYOUT_SHAPES[layout.id].map((width, index) => (
                  <span
                    key={index}
                    className="rounded bg-royal/70"
                    style={{ flexGrow: width }}
                  />
                ))}
              </span>
              <span className="mt-1 block leading-tight">{layout.label}</span>
            </button>
          ))}
        </div>
      </PropertyBlock>

      <PropertyBlock title="Size">
        <NumberField
          label="Width (%)"
          value={style.width}
          min={10}
          max={100}
          help="Controls how wide this section appears on the page."
          onChange={(value) => onNumber("width", value)}
        />
        <NumberField
          label="Maximum width (px)"
          value={style.maxWidth}
          min={320}
          max={1600}
          help="Stops the section from becoming too wide on large screens."
          onChange={(value) => onNumber("maxWidth", value)}
        />
        <NumberField
          label="Height (px, 0 = automatic)"
          value={style.height}
          min={0}
          max={1200}
          onChange={(value) => onNumber("height", value)}
        />
        <NumberField
          label="Minimum height (px)"
          value={style.minHeight}
          min={0}
          max={1200}
          onChange={(value) => onNumber("minHeight", value)}
        />
      </PropertyBlock>

      <PropertyBlock title="Content Alignment">
        <SelectField
          label="Content across"
          help="Choose where your text and images should appear."
          value={style.contentAlign ?? ""}
          options={[
            { value: "", label: "Default" },
            { value: "start", label: "Start" },
            { value: "center", label: "Center" },
            { value: "end", label: "End" },
          ]}
          onChange={(value) =>
            onAlign("contentAlign", (value || "start") as "start")
          }
        />
        <SelectField
          label="Content up / down"
          value={style.verticalAlign ?? ""}
          options={[
            { value: "", label: "Default" },
            { value: "start", label: "Top" },
            { value: "center", label: "Middle" },
            { value: "end", label: "Bottom" },
          ]}
          onChange={(value) =>
            onAlign("verticalAlign", (value || "start") as "start")
          }
        />
      </PropertyBlock>
    </div>
  );
}

function ShapesPanel({
  selectedId,
  shapes,
  shape,
  shapeId,
  onSelect,
  onAdd,
  onUpdate,
  onDelete,
}: {
  selectedId: string | null;
  shapes: Shape[];
  shape?: Shape;
  shapeId: string | null;
  onSelect: (id: string) => void;
  onAdd: (type?: ShapeType) => void;
  onUpdate: (patch: Partial<Shape>) => void;
  onDelete: (id: string) => void;
}) {
  if (!selectedId) {
    return (
      <AdminAlert tone="info">
        Select a section before adding a shape.
      </AdminAlert>
    );
  }
  const shapePreview = (type: ShapeType) => {
    const base = { backgroundColor: "#2f54b0" } as React.CSSProperties;
    switch (type) {
      case "circle":
        return { ...base, borderRadius: "50%" };
      case "oval":
        return { ...base, borderRadius: "50%/35%" };
      case "triangle":
        return { ...base, clipPath: "polygon(50% 0,100% 100%,0 100%)" };
      case "polygon":
        return {
          ...base,
          clipPath: "polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)",
        };
      case "blob":
        return { ...base, borderRadius: "55% 45% 62% 38% / 45% 55% 40% 60%" };
      case "wave":
        return { ...base, borderRadius: "50% 50% 0 0 / 30% 30% 0 0" };
      case "curved-divider":
        return { ...base, borderRadius: "0 0 100% 100% / 0 0 60% 60%" };
      case "diagonal-divider":
        return { ...base, clipPath: "polygon(0 0,100% 0,100% 35%,0 100%)" };
      case "line":
        return { ...base, height: 3 };
      case "dots":
        return {
          backgroundImage: "radial-gradient(#2f54b0 30%, transparent 31%)",
          backgroundSize: "8px 8px",
        } as React.CSSProperties;
      case "background":
        return { backgroundColor: "#f5c518" } as React.CSSProperties;
      case "rounded-rectangle":
        return { ...base, borderRadius: 6 };
      default:
        return base;
    }
  };

  return (
    <div className="space-y-4">
      <PropertyBlock title="Add a decoration">
        <p className="text-xs text-slate">
          Tap a decoration to add it to the selected section. Decorations sit
          behind the content and never block buttons or links.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {SHAPE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onAdd(type)}
              className="rounded-xl border border-line bg-white p-2 text-center text-[11px] font-bold capitalize text-navy transition hover:border-gold hover:bg-gold/10"
              title={`Add ${type.replace(/-/g, " ")}`}
            >
              <span className="grid h-9 place-items-center rounded-lg bg-mist">
                <span className="h-5 w-9" style={shapePreview(type)} />
              </span>
              <span className="mt-1 block leading-tight">
                {type.replace(/-/g, " ")}
              </span>
              <span className="mt-0.5 block text-[10px] font-bold text-royal">
                + Add
              </span>
            </button>
          ))}
        </div>
      </PropertyBlock>

      {shapes.length > 0 ? (
        <PropertyBlock title="Shapes in this section">
          <div className="flex flex-wrap gap-2">
            {shapes.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-pressed={shapeId === item.id}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  shapeId === item.id
                    ? "bg-navy text-white"
                    : "bg-white text-navy ring-1 ring-line"
                }`}
              >
                Shape {index + 1}
              </button>
            ))}
          </div>
        </PropertyBlock>
      ) : null}

      {shape ? (
        <>
          <PropertyBlock title="Shape">
            <SelectField
              label="Shape type"
              value={shape.type}
              options={SHAPE_TYPES.map((type) => ({
                value: type,
                label: type.replace(/-/g, " "),
              }))}
              onChange={(value) => onUpdate({ type: value as Shape["type"] })}
            />
            <SelectField
              label="Position"
              help="Choose where the decoration sits in the section."
              value={shape.placement}
              options={SHAPE_PLACEMENTS.map((place) => ({
                value: place,
                label: place.replace(/-/g, " "),
              }))}
              onChange={(value) =>
                onUpdate({ placement: value as Shape["placement"] })
              }
            />
            <ColorField
              label="Shape color"
              value={shape.color}
              onChange={(value) => onUpdate({ color: value })}
            />
          </PropertyBlock>

          <PropertyBlock title="Size and position">
            <NumberField
              label="Width (px)"
              value={shape.width}
              min={20}
              max={1200}
              onChange={(value) => onUpdate({ width: value })}
            />
            <NumberField
              label="Height (px)"
              value={shape.height}
              min={2}
              max={900}
              onChange={(value) => onUpdate({ height: value })}
            />
            <NumberField
              label="Transparency"
              value={shape.opacity}
              min={0.05}
              max={1}
              step={0.05}
              help="Controls how visible this decoration appears. 1 is fully visible, 0 is almost invisible."
              onChange={(value) => onUpdate({ opacity: value })}
            />
            <NumberField
              label="Move left / right (%)"
              value={shape.x}
              min={-100}
              max={100}
              help="Slides the decoration sideways."
              onChange={(value) => onUpdate({ x: value })}
            />
            <NumberField
              label="Move up / down (%)"
              value={shape.y}
              min={-100}
              max={100}
              help="Slides the decoration up or down."
              onChange={(value) => onUpdate({ y: value })}
            />
          </PropertyBlock>

          <details className="rounded-2xl border border-line bg-mist/40 p-3">
            <summary className="cursor-pointer text-xs font-bold text-navy">
              Advanced Settings
            </summary>
            <div className="mt-3 space-y-3">
              <NumberField
                label="Rotation (degrees)"
                value={shape.rotation}
                min={-360}
                max={360}
                onChange={(value) => onUpdate({ rotation: value })}
              />
              <NumberField
                label="Rounded corners (px)"
                value={shape.radius}
                min={0}
                max={300}
                onChange={(value) => onUpdate({ radius: value })}
              />
              <NumberField
                label="Layer position"
                value={shape.layer}
                min={-10}
                max={10}
                help="Higher layers appear in front of lower ones."
                onChange={(value) => onUpdate({ layer: value })}
              />
              <ColorField
                label="Border color"
                value={shape.borderColor}
                onChange={(value) => onUpdate({ borderColor: value })}
              />
              <NumberField
                label="Border thickness (px)"
                value={shape.borderWidth}
                min={0}
                max={20}
                onChange={(value) => onUpdate({ borderWidth: value })}
              />
            </div>
          </details>

          <button
            type="button"
            className={`w-full ${dangerBtnClass}`}
            onClick={() => onDelete(shape.id)}
          >
            Remove this shape
          </button>
          <p className="text-xs text-slate">
            Shapes are decorative only. They never block buttons, links or
            scrolling.
          </p>
        </>
      ) : (
        <AdminAlert tone="info">
          {shapes.length > 0
            ? "Pick a shape above to change it."
            : "Shapes you add will appear here."}
        </AdminAlert>
      )}
    </div>
  );
}

function SpacingPanel({
  style,
  onChange,
  onPreset,
}: {
  style?: SectionStyle;
  onChange: (key: SectionNumberKey, value: number) => void;
  onPreset: (top: number, bottom: number) => void;
}) {
  if (!style) {
    return (
      <AdminAlert tone="info">
        Select a section to change its spacing.
      </AdminAlert>
    );
  }
  return (
    <div className="space-y-4">
      <PropertyBlock title="Inner Spacing">
        <NumberField
          label="Top (px)"
          help="Controls the space inside the section."
          value={style.paddingTop}
          min={0}
          max={240}
          onChange={(value) => onChange("paddingTop", value)}
        />
        <NumberField
          label="Right (px)"
          value={style.paddingRight}
          min={0}
          max={240}
          onChange={(value) => onChange("paddingRight", value)}
        />
        <NumberField
          label="Bottom (px)"
          value={style.paddingBottom}
          min={0}
          max={240}
          onChange={(value) => onChange("paddingBottom", value)}
        />
        <NumberField
          label="Left (px)"
          value={style.paddingLeft}
          min={0}
          max={240}
          onChange={(value) => onChange("paddingLeft", value)}
        />
      </PropertyBlock>

      <PropertyBlock title="Gaps between items">
        <NumberField
          label="Column gap (px)"
          value={style.columnGap}
          min={0}
          max={120}
          onChange={(value) => onChange("columnGap", value)}
        />
        <NumberField
          label="Row gap (px)"
          value={style.rowGap}
          min={0}
          max={120}
          onChange={(value) => onChange("rowGap", value)}
        />
      </PropertyBlock>

      <PropertyBlock title="Quick spacing">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => onPreset(32, 32)}
          >
            Small
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => onPreset(64, 64)}
          >
            Medium
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => onPreset(112, 112)}
          >
            Large
          </button>
        </div>
      </PropertyBlock>
    </div>
  );
}

function ResponsivePanel({
  device,
  onDevice,
  role,
  roleLabel,
  typography,
  override,
  onOverride,
  onSize,
  responsive,
  onResponsive,
  onClear,
}: {
  device: Device;
  onDevice: (device: Device) => void;
  role: TypographyRole;
  roleLabel: string;
  typography: Typography;
  override: boolean;
  onOverride: (value: boolean) => void;
  onSize: (value: number) => void;
  responsive?: ResponsiveSectionStyle;
  onResponsive: (patch: Partial<ResponsiveSectionStyle>) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-4">
      <PropertyBlock title="Device preview">
        <div className="grid grid-cols-3 gap-2">
          {DEVICES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onDevice(item)}
              aria-pressed={device === item}
              className={`rounded-full px-2 py-2 text-[11px] font-bold ${
                device === item
                  ? "bg-navy text-white"
                  : "bg-white text-navy ring-1 ring-line"
              }`}
            >
              {DEVICE_LABEL[item]}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate">
          The preview is drawn at a real {DEVICE_LABEL[device].toLowerCase()}{" "}
          width ({DEVICE_WIDTH[device]}px), so columns, fonts and the menu adapt
          just like on a real device. Most sections adjust automatically — you
          only need the settings below for special cases.
        </p>
        <div className="flex overflow-hidden rounded-full border border-line text-[11px] font-bold">
          <button
            type="button"
            onClick={() => onOverride(false)}
            aria-pressed={!override}
            className={`flex-1 px-2 py-2 ${
              !override ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            Whole design
          </button>
          <button
            type="button"
            onClick={() => onOverride(true)}
            aria-pressed={override}
            className={`flex-1 px-2 py-2 ${
              override ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            This section
          </button>
        </div>
        <NumberField
          label={`${roleLabel} font size on ${DEVICE_LABEL[device].toLowerCase()} (px)`}
          value={typography.sizes?.[device]}
          min={8}
          max={120}
          onChange={onSize}
        />
        <p className="text-xs text-slate">
          Text style: {roleLabel}. Choose another text style in the Fonts &amp;
          Text tool to change its size.
        </p>
      </PropertyBlock>

      <PropertyBlock
        title={`Section layout on ${DEVICE_LABEL[device].toLowerCase()}`}
      >
        <SelectField
          label="Layout on this device"
          help="Most sections adjust automatically on phones and tablets. Choose a layout here only if you want this device to look different."
          value={responsive?.layout ?? ""}
          options={[
            { value: "", label: "Use the normal layout" },
            ...LAYOUTS.map((layout) => ({
              value: layout.id,
              label: layout.label,
            })),
          ]}
          onChange={(value) =>
            onResponsive({
              layout: (value || undefined) as LayoutId | undefined,
            })
          }
        />
        <NumberField
          label="Width (%)"
          value={responsive?.width}
          min={10}
          max={100}
          onChange={(value) => onResponsive({ width: value })}
        />
        <NumberField
          label="Maximum width (px)"
          value={responsive?.maxWidth}
          min={320}
          max={1600}
          onChange={(value) => onResponsive({ maxWidth: value })}
        />
        <NumberField
          label="Inner spacing at top (px)"
          value={responsive?.paddingTop}
          min={0}
          max={240}
          onChange={(value) => onResponsive({ paddingTop: value })}
        />
        <NumberField
          label="Inner spacing at bottom (px)"
          value={responsive?.paddingBottom}
          min={0}
          max={240}
          onChange={(value) => onResponsive({ paddingBottom: value })}
        />
        <NumberField
          label="Column gap (px)"
          value={responsive?.columnGap}
          min={0}
          max={120}
          onChange={(value) => onResponsive({ columnGap: value })}
        />
        <NumberField
          label="Row gap (px)"
          value={responsive?.rowGap}
          min={0}
          max={120}
          onChange={(value) => onResponsive({ rowGap: value })}
        />
        <button
          type="button"
          className={`w-full ${secondaryBtnClass}`}
          onClick={() => onResponsive({ hidden: true })}
        >
          Hide on {DEVICE_LABEL[device].toLowerCase()}
        </button>
        {responsive?.hidden ? (
          <button
            type="button"
            className={`w-full ${secondaryBtnClass}`}
            onClick={() => onResponsive({ hidden: false })}
          >
            Show on {DEVICE_LABEL[device].toLowerCase()}
          </button>
        ) : null}
        <button
          type="button"
          className={`w-full ${dangerBtnClass}`}
          onClick={onClear}
          disabled={!responsive}
        >
          Clear {DEVICE_LABEL[device].toLowerCase()} override
        </button>
      </PropertyBlock>
    </div>
  );
}
