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
  mergeSiteDesign,
  newShape,
  type Device,
  type LayoutId,
  type ResponsiveSectionStyle,
  type SectionStyle,
  type Shape,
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
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

const DEVICE_LABEL: Record<Device, string> = {
  desktop: "Computer",
  tablet: "Tablet",
  mobile: "Phone",
};

const PANELS: { id: PanelId; label: string; icon: string }[] = [
  { id: "sections", label: "Sections", icon: "☰" },
  { id: "typography", label: "Typography", icon: "Aa" },
  { id: "layout", label: "Layout", icon: "▦" },
  { id: "shapes", label: "Shapes", icon: "◇" },
  { id: "background", label: "Background", icon: "▨" },
  { id: "spacing", label: "Spacing", icon: "↔" },
  { id: "borders", label: "Borders", icon: "▢" },
  { id: "responsive", label: "Responsive", icon: "▤" },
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
  const [confirmShapeDelete, setConfirmShapeDelete] = useState<string | null>(
    null,
  );
  const [customEditId, setCustomEditId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customText, setCustomText] = useState("");
  const [customImage, setCustomImage] = useState("");

  const dirty = JSON.stringify(design) !== savedJson;

  const notify = useCallback<Notify>(
    (toast) => onNotify?.(toast),
    [onNotify],
  );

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
    const update = () => setWrapWidth(el.clientWidth);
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
        setSiteDraft(
          json.siteDraft ? cleanSiteDesign(json.siteDraft) : null,
        );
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
    compare === "published" ? publishedEffective : effective;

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
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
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

  /* ---- shapes ---- */

  function addShape() {
    if (!selectedId) return;
    const next = clone(design);
    const style = styleIn(next, selectedId);
    const shape = newShape((style.shapes ?? []).length + 1);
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
      if (!res.ok)
        throw new Error(json.error || "Could not reset the draft.");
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
        setPanel("layout");
      }
    };
    frameDoc.addEventListener("click", onClick, true);
    return () => frameDoc.removeEventListener("click", onClick, true);
  }, [frameDoc]);

  useEffect(() => {
    if (!frameDoc) return;
    return applySiteDesign(frameDoc, previewDesign, refs, {
      showBoundaries: compare === "draft",
      selectedId: compare === "draft" ? selectedId : null,
    });
  }, [frameDoc, previewDesign, refs, compare, selectedId]);

  const targetWidth = DEVICE_WIDTH[device];
  const frameScale =
    wrapWidth > 0 ? Math.min(1, wrapWidth / targetWidth) : 1;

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
    <div className="space-y-4">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website · Visual design"
          title="Design Builder"
          text="Pick a page, click a section, then change how it looks. Save a draft whenever you like — the website only changes when you press Publish."
        />

        <div className="flex flex-wrap items-center gap-2">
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
              Your changes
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
              Live version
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
            ↻ Refresh preview
          </button>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => setConfirmDraftReset(true)}
            disabled={loading || saving}
          >
            Reset draft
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
            onClick={() => void publish()}
            disabled={loading || saving || publishing || compare === "published"}
          >
            {publishing ? "Publishing…" : "Publish"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`rounded-full px-3 py-1 font-bold ${
              dirty
                ? "bg-gold/20 text-navy"
                : "bg-mist text-slate"
            }`}
          >
            {dirty ? "Unsaved design changes" : "Draft is saved"}
          </span>
          <span className="text-slate">
            {scopeMode === "site"
              ? "Editing the design shared by every page."
              : `Editing ${pageTitle}.`}
          </span>
          {compare === "published" ? (
            <span className="font-semibold text-royal">
              Showing the live published version. Switch back to Your changes to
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

      <section className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        {/* ---------- left: tools and sections ---------- */}
        <div className="space-y-3">
          <div className="rounded-3xl border border-line bg-white p-3 shadow-sm">
            <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Design tools
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1 xl:grid-cols-2">
              {PANELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPanel(item.id)}
                  aria-pressed={panel === item.id}
                  className={`flex items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-bold transition ${
                    panel === item.id
                      ? "bg-navy text-white"
                      : "text-navy hover:bg-mist"
                  }`}
                >
                  <span className="w-5 text-center text-sm">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2 px-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                Sections
              </p>
              <button
                type="button"
                onClick={clearActiveSection}
                className="text-xs font-bold text-royal underline"
              >
                Clear selection
              </button>
            </div>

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
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(id);
                          setShapeId(null);
                          setCompare("draft");
                        }}
                        className="min-w-0 flex-1 truncate rounded-lg px-1 py-1 text-left text-xs font-bold text-navy"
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
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
              {DEVICES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDevice(item)}
                  aria-pressed={device === item}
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
            <span className="text-xs text-slate">
              Click a section in the preview to edit its design
            </span>
          </div>

          <div className="bg-mist/50 p-3">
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

            <div
              ref={wrapRef}
              className="relative mx-auto overflow-hidden rounded-xl border border-line bg-white"
              style={{ height: "70vh" }}
            >
              {!frameDoc && !blocked ? (
                <div className="absolute inset-0 z-10 grid place-items-center bg-white/80 text-sm font-semibold text-slate">
                  Loading the page…
                </div>
              ) : null}
              {blocked ? (
                <div className="absolute inset-0 z-10 grid place-items-center bg-white p-6 text-center text-sm text-red-700">
                  This page cannot be shown in the editor. Ask the developer to
                  allow the site to frame itself.
                </div>
              ) : null}
              <iframe
                key={`${scope}-${currentPath}-${reloadKey}`}
                ref={frameRef}
                src={`${currentPath}?nu-edit=1`}
                title={`Design preview of ${pageTitle}`}
                style={{
                  width: targetWidth,
                  height: `calc(70vh / ${frameScale})`,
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
        </div>

        {/* ---------- right: properties ---------- */}
        <div className="rounded-3xl border border-line bg-white p-4 shadow-sm">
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

          {compare === "published" ? (
            <div className="mt-3">
              <AdminAlert tone="info">
                You are looking at the live version. Switch to Your changes to
                edit the draft.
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
                onReset={() =>
                  selectedId && setConfirmSectionReset(selectedId)
                }
                onDelete={() =>
                  selectedId && setConfirmCustomDelete(selectedId)
                }
              />
            ) : null}

            {panel === "typography" ? (
              <div className="space-y-4">
                <SelectField
                  label="Text style"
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
                  label="Font family"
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
                  <p className={labelClass}>Font size (pixels)</p>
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

                <NumberField
                  label="Font weight"
                  value={currentTypography.weight}
                  min={100}
                  max={900}
                  step={100}
                  onChange={(value) =>
                    updateTypography(typographyRole, { weight: value })
                  }
                />
                <NumberField
                  label="Line height"
                  value={currentTypography.lineHeight}
                  min={0.8}
                  max={3}
                  step={0.1}
                  onChange={(value) =>
                    updateTypography(typographyRole, { lineHeight: value })
                  }
                />
                <NumberField
                  label="Letter spacing (px)"
                  value={currentTypography.letterSpacing}
                  min={-5}
                  max={20}
                  step={0.5}
                  onChange={(value) =>
                    updateTypography(typographyRole, { letterSpacing: value })
                  }
                />
                <SelectField
                  label="Alignment"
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
                      align: value
                        ? (value as Typography["align"])
                        : undefined,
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
                <ColorField
                  label="Text color"
                  value={currentTypography.color ?? ""}
                  onChange={(value) =>
                    updateTypography(typographyRole, { color: value })
                  }
                />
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
                <ColorField
                  label="Background color"
                  value={selectedStyle?.background ?? ""}
                  onChange={(value) =>
                    selectedId &&
                    updateSectionStyle(selectedId, { background: value })
                  }
                />
                <TextField
                  label="Background image address"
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
                  label="Corner radius (px)"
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

      {/* ---------- dialogs ---------- */}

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
        itemName={confirmSectionReset ? titleOf(confirmSectionReset) : undefined}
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
  onChange,
}: {
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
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
  onChange,
}: {
  label: string;
  value: T | "";
  options: { value: T | ""; label: string }[];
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
}) {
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
      <button type="button" className={`w-full ${secondaryBtnClass}`} onClick={onEdit}>
        ✎ Edit content
      </button>
      <button
        type="button"
        className={`w-full ${secondaryBtnClass}`}
        onClick={onDuplicate}
      >
        ⧉ Duplicate section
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
        ↺ Reset this section’s design
      </button>
      {selectedCustom ? (
        <button type="button" className={`w-full ${dangerBtnClass}`} onClick={onDelete}>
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
  onAlign: (key: "contentAlign" | "verticalAlign", value: "start" | "center" | "end") => void;
}) {
  if (!style) {
    return (
      <AdminAlert tone="info">Select a section to change its layout.</AdminAlert>
    );
  }
  return (
    <div className="space-y-4">
      <PropertyBlock title="Pick a layout">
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
          onChange={(value) => onNumber("width", value)}
        />
        <NumberField
          label="Maximum width (px)"
          value={style.maxWidth}
          min={320}
          max={1600}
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

      <PropertyBlock title="Alignment">
        <SelectField
          label="Content across"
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
  onAdd: () => void;
  onUpdate: (patch: Partial<Shape>) => void;
  onDelete: (id: string) => void;
}) {
  if (!selectedId) {
    return (
      <AdminAlert tone="info">Select a section before adding a shape.</AdminAlert>
    );
  }
  return (
    <div className="space-y-4">
      <button type="button" className={`w-full ${secondaryBtnClass}`} onClick={onAdd}>
        + Add a shape
      </button>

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
              label="Placement"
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
              label="Rotation (degrees)"
              value={shape.rotation}
              min={-360}
              max={360}
              onChange={(value) => onUpdate({ rotation: value })}
            />
            <NumberField
              label="Opacity"
              value={shape.opacity}
              min={0.05}
              max={1}
              step={0.05}
              onChange={(value) => onUpdate({ opacity: value })}
            />
            <NumberField
              label="Corner radius (px)"
              value={shape.radius}
              min={0}
              max={300}
              onChange={(value) => onUpdate({ radius: value })}
            />
            <NumberField
              label="Horizontal position (%)"
              value={shape.x}
              min={-100}
              max={100}
              onChange={(value) => onUpdate({ x: value })}
            />
            <NumberField
              label="Vertical position (%)"
              value={shape.y}
              min={-100}
              max={100}
              onChange={(value) => onUpdate({ y: value })}
            />
            <NumberField
              label="Layer"
              value={shape.layer}
              min={-10}
              max={10}
              onChange={(value) => onUpdate({ layer: value })}
            />
          </PropertyBlock>

          <PropertyBlock title="Border">
            <ColorField
              label="Border color"
              value={shape.borderColor}
              onChange={(value) => onUpdate({ borderColor: value })}
            />
            <NumberField
              label="Border width (px)"
              value={shape.borderWidth}
              min={0}
              max={20}
              onChange={(value) => onUpdate({ borderWidth: value })}
            />
          </PropertyBlock>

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
      <AdminAlert tone="info">Select a section to change its spacing.</AdminAlert>
    );
  }
  return (
    <div className="space-y-4">
      <PropertyBlock title="Padding around content">
        <NumberField
          label="Top (px)"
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
      <PropertyBlock title="Preview and edit size">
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
          The preview is {DEVICE_WIDTH[device]}px wide. Font sizes can be
          different on each size.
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
          Typography role: {roleLabel}. Choose another role in the Typography
          tool to change its size.
        </p>
      </PropertyBlock>

      <PropertyBlock title={`Section layout on ${DEVICE_LABEL[device].toLowerCase()}`}>
        <SelectField
          label="Layout override"
          value={responsive?.layout ?? ""}
          options={[
            { value: "", label: "Use the normal layout" },
            ...LAYOUTS.map((layout) => ({
              value: layout.id,
              label: layout.label,
            })),
          ]}
          onChange={(value) =>
            onResponsive({ layout: (value || undefined) as LayoutId | undefined })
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
          label="Top padding (px)"
          value={responsive?.paddingTop}
          min={0}
          max={240}
          onChange={(value) => onResponsive({ paddingTop: value })}
        />
        <NumberField
          label="Bottom padding (px)"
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
