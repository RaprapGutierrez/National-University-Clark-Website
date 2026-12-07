"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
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

type Values = Record<string, unknown>;
type ListItem = Record<string, unknown>;
type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};

/* -------------------------------------------------------------------------- */
/*  Navigation + routes                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Top navigation of the editor. `key` is matched against `section.page`
 * (letters only, lowercase), `path` is the live page shown in the preview.
 * Change the paths to match your real website routes.
 */
const NAV = [
  { key: "home", label: "Home", path: "/" },
  { key: "admission", label: "Admission", path: "/admission" },
  { key: "studentlife", label: "Student Life", path: "/student-life" },
  { key: "about", label: "About", path: "/about" },
  { key: "research", label: "Research", path: "/research" },
  { key: "alumni", label: "Alumni", path: "/alumni" },
  { key: "news", label: "News", path: "/news" },
] as const;

type NavKey = (typeof NAV)[number]["key"];

/**
 * Optional: the live page for a specific section (the second row of buttons).
 * Key = section id from SITE_SECTIONS. If a section is not listed here, the
 * preview shows the page route from NAV above.
 *
 * Example:
 *   "student-life-organizations": "/student-life/organizations",
 */
const SECTION_ROUTES: Record<string, string> = {};

function normalizePage(page: string) {
  return page.toLowerCase().replace(/[^a-z]/g, "");
}

function navKeyFor(page: string): NavKey | null {
  const p = normalizePage(page);
  return NAV.find((n) => p.includes(n.key))?.key ?? null;
}

/* -------------------------------------------------------------------------- */
/*  Matching text on the live page to schema fields                            */
/* -------------------------------------------------------------------------- */

type EditTarget =
  | { kind: "section" }
  | { kind: "field"; fieldId: string }
  | { kind: "item"; fieldId: string; index: number };

type Entry = {
  text: string;
  target: Exclude<EditTarget, { kind: "section" }>;
  subId?: string;
  image: boolean;
  isLines: boolean;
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

function collectEntries(fields: SiteField[], values: Values): Entry[] {
  const out: Entry[] = [];

  function push(
    value: unknown,
    base: Pick<Entry, "target" | "subId">,
    kind: { image: boolean },
  ) {
    if (typeof value === "string") {
      const text = norm(value);
      if (text) out.push({ ...base, text, image: kind.image, isLines: false });
    } else if (Array.isArray(value)) {
      value.forEach((line) => {
        if (typeof line !== "string") return;
        const text = norm(line);
        if (text) out.push({ ...base, text, image: false, isLines: true });
      });
    }
  }

  for (const f of fields) {
    const v = values[f.id];
    if (f.type === "list") {
      const items = (Array.isArray(v) ? v : []) as ListItem[];
      items.forEach((item, index) => {
        for (const sf of f.fields) {
          push(
            item[sf.id],
            { target: { kind: "item", fieldId: f.id, index }, subId: sf.id },
            { image: sf.type === "image" },
          );
        }
      });
    } else {
      push(v, { target: { kind: "field", fieldId: f.id } }, { image: false });
    }
  }
  return out;
}

function valueAt(vals: Values, e: Entry): unknown {
  const raw = vals[e.target.fieldId];
  if (e.target.kind === "item") {
    const item = (Array.isArray(raw) ? raw : [])[e.target.index] as
      | ListItem
      | undefined;
    return item?.[e.subId ?? ""];
  }
  return raw;
}

const FRAME_CSS = `
  [data-cms-hit]{outline:1px dashed rgba(37,99,235,.35);outline-offset:2px;cursor:pointer !important;transition:outline-color .12s, background-color .12s}
  [data-cms-hit]:hover{outline:2px solid #2563eb;outline-offset:3px;background-color:rgba(37,99,235,.10)}
`;

/* -------------------------------------------------------------------------- */
/*  Main component                                                             */
/* -------------------------------------------------------------------------- */

export function SiteContentManager() {
  const [navKey, setNavKey] = useState<NavKey>(NAV[0].key);
  const navItem = NAV.find((n) => n.key === navKey)!;

  const sectionsOfNav = useMemo(
    () => SITE_SECTIONS.filter((s) => navKeyFor(s.page) === navKey),
    [navKey],
  );

  const [sectionId, setSectionId] = useState<string>(
    () => SITE_SECTIONS.find((s) => navKeyFor(s.page) === NAV[0].key)?.id ?? "",
  );
  const section = useMemo(
    () => SITE_SECTIONS.find((s) => s.id === sectionId) ?? null,
    [sectionId],
  );

  const [values, setValues] = useState<Values>({});
  const [customized, setCustomized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [media, setMedia] = useState<MediaPick[]>([]);

  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [reloadKey, setReloadKey] = useState(0);
  const [frameDoc, setFrameDoc] = useState<Document | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const [target, setTarget] = useState<EditTarget | null>(null);
  const snapshotRef = useRef<Values>({});

  const route = (section && SECTION_ROUTES[section.id]) || navItem.path;

  /* ---- navigation handlers ---- */

  function pickNav(key: NavKey) {
    setNavKey(key);
    const first = SITE_SECTIONS.find((s) => navKeyFor(s.page) === key);
    setSectionId(first?.id ?? "");
    setError("");
    setInfo("");
  }

  function pickSection(id: string) {
    setSectionId(id);
    setError("");
    setInfo("");
  }

  /* ---- load section values ---- */

  useEffect(() => {
    if (!sectionId) {
      setValues({});
      setCustomized(false);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await adminFetch(`/api/admin/site-content?id=${sectionId}`);
        const json = await res.json();
        if (!res.ok)
          throw new Error(json.error || "Could not load this section.");
        if (!cancelled) {
          setValues(json.values as Values);
          setCustomized(Boolean(json.customized));
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Could not load.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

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

  /* ---- field edits ---- */

  function setField(id: string, value: unknown) {
    setValues((v) => ({ ...v, [id]: value }));
    setInfo("");
  }

  /* ---- live preview: mark editable text + handle clicks ---- */

  const hitsRef = useRef<Hit[]>([]);
  const openRef = useRef<(t: EditTarget) => void>(() => undefined);

  const openModal = useCallback(
    (t: EditTarget) => {
      snapshotRef.current = values;
      setError("");
      setInfo("");
      setTarget(t);
    },
    [values],
  );
  openRef.current = openModal;

  // Reset the frame handle whenever the page being previewed changes.
  useEffect(() => {
    setFrameDoc(null);
  }, [route, reloadKey]);

  // Attach style + click handler once the page inside the frame has loaded.
  useEffect(() => {
    if (!frameDoc) return;

    const style = frameDoc.createElement("style");
    style.setAttribute("data-cms-style", "1");
    style.textContent = FRAME_CSS;
    frameDoc.head.appendChild(style);

    function onClick(e: MouseEvent) {
      const el = (e.target as Element | null)?.closest?.("[data-cms-hit]");
      // Never let links navigate away inside the editor preview.
      e.preventDefault();
      e.stopPropagation();
      if (!el) return;
      const hit = hitsRef.current.find((h) => h.el === el);
      if (hit) openRef.current(hit.entry.target);
    }

    frameDoc.addEventListener("click", onClick, true);
    return () => {
      frameDoc.removeEventListener("click", onClick, true);
      style.remove();
    };
  }, [frameDoc]);

  // Mark the elements on the live page that match editable text.
  useEffect(() => {
    if (!frameDoc || !section || loading) return;

    frameDoc
      .querySelectorAll("[data-cms-hit]")
      .forEach((el) => el.removeAttribute("data-cms-hit"));
    hitsRef.current = [];

    const entries = collectEntries(section.fields, values);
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

    frameDoc.body.querySelectorAll("*").forEach((el) => {
      if (skip.has(el.tagName)) return;

      let entry: Entry | undefined;

      if (el.tagName === "IMG") {
        const src = el.getAttribute("src") ?? "";
        const path = imagePath(src);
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
        if (t.length < 2) return;
        entry =
          textEntries.find((e) => e.text === t) ??
          (t.length >= 12
            ? textEntries.find(
                (e) => e.text.length > t.length && e.text.includes(t),
              )
            : undefined);
      }

      if (!entry) return;
      el.setAttribute("data-cms-hit", String(hitsRef.current.length));
      hitsRef.current.push({ el, entry });
    });
  }, [frameDoc, section, values, loading]);

  /* ---- save / reset ---- */

  async function save(): Promise<Values | null> {
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch(`/api/admin/site-content?id=${sectionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Could not save. Please try again.");
      const saved = json.values as Values;
      setValues(saved);
      setCustomized(true);
      setInfo("Saved. The website shows your changes within a minute.");
      return saved;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  // Show the saved words in the preview straight away.
  function patchPreview(saved: Values, t: EditTarget) {
    for (const { el, entry } of hitsRef.current) {
      if (
        t.kind === "field" &&
        !(entry.target.kind === "field" && entry.target.fieldId === t.fieldId)
      )
        continue;
      if (
        t.kind === "item" &&
        !(
          entry.target.kind === "item" &&
          entry.target.fieldId === t.fieldId &&
          entry.target.index === t.index
        )
      )
        continue;
      if (entry.isLines) continue;
      const v = valueAt(saved, entry);
      if (typeof v !== "string" || !v.trim()) continue;
      if (entry.image) {
        el.setAttribute("src", v);
        el.removeAttribute("srcset");
      } else {
        el.textContent = v;
      }
    }
  }

  async function saveFromModal() {
    if (!target) return;
    const saved = await save();
    if (saved) {
      patchPreview(saved, target);
      setTarget(null);
    }
  }

  function cancelModal() {
    setValues(snapshotRef.current);
    setTarget(null);
  }

  async function reset() {
    if (!window.confirm("Go back to the original text for this section?"))
      return;
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch(`/api/admin/site-content?id=${sectionId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not reset.");
      setValues(json.values as Values);
      setCustomized(false);
      setInfo("Back to the original text.");
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reset.");
    } finally {
      setSaving(false);
    }
  }

  // Close the modal with Escape.
  useEffect(() => {
    if (!target) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") cancelModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  /* ---- render ---- */

  return (
    <div className="space-y-6">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website editor"
          title="Website Editor"
          text="Pick a page, then click any text or photo on it to change it. Your edits show on the website after you save."
        />

        {/* Page navigation */}
        <nav aria-label="Website pages" className="mt-4 flex flex-wrap gap-2">
          {NAV.map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => pickNav(n.key)}
              aria-current={n.key === navKey ? "page" : undefined}
              className={n.key === navKey ? primaryBtnClass : secondaryBtnClass}
            >
              {n.label}
            </button>
          ))}
        </nav>

        {/* Sub-navigation (e.g. Student Life → Organizations) */}
        {sectionsOfNav.length > 1 ? (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-sm font-semibold text-navy">
              {navItem.label} pages
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sectionsOfNav.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pickSection(s.id)}
                  aria-current={s.id === sectionId ? "true" : undefined}
                  className={
                    s.id === sectionId ? primaryBtnClass : secondaryBtnClass
                  }
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </AdminPanel>

      <AdminPanel className="admin-fade-delay">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-navy">
              {section ? section.title : navItem.label}
            </p>
            <p className="mt-1 text-sm text-slate">
              {section
                ? customized
                  ? "This section has your own text."
                  : "This section still shows the original text."
                : "No editable text has been set up for this page yet."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={
                device === "desktop" ? primaryBtnClass : secondaryBtnClass
              }
              onClick={() => setDevice("desktop")}
            >
              Computer
            </button>
            <button
              type="button"
              className={
                device === "mobile" ? primaryBtnClass : secondaryBtnClass
              }
              onClick={() => setDevice("mobile")}
            >
              Phone
            </button>
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Refresh preview
            </button>
            {section ? (
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => openModal({ kind: "section" })}
                disabled={loading}
              >
                Edit all text in this section
              </button>
            ) : null}
            {section && customized ? (
              <button
                type="button"
                className={dangerBtnClass}
                onClick={reset}
                disabled={saving}
              >
                Use original text
              </button>
            ) : null}
          </div>
        </div>

        {section?.help ? (
          <p className="mt-2 text-xs text-slate">{section.help}</p>
        ) : null}

        {error && !target ? <AdminAlert>{error}</AdminAlert> : null}
        {info && !target ? (
          <AdminAlert tone="success">{info}</AdminAlert>
        ) : null}

        {/* Live view */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-mist/50 p-2 sm:p-3">
          <div className="mb-2 flex items-center gap-2 px-1 text-xs text-slate">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-gold"
              aria-hidden
            />
            <span className="truncate">Live view · {route}</span>
            {section ? (
              <span className="ml-auto hidden sm:inline">
                Click any dotted text or photo to edit it
              </span>
            ) : null}
          </div>

          <div
            className={`mx-auto transition-[max-width] duration-200 ${
              device === "mobile" ? "max-w-[390px]" : "max-w-full"
            }`}
          >
            <iframe
              key={`${route}-${reloadKey}`}
              ref={frameRef}
              src={route}
              title={`Live view of ${navItem.label}`}
              className="h-[70vh] w-full rounded-xl border border-line bg-white"
              onLoad={() => {
                try {
                  setFrameDoc(frameRef.current?.contentDocument ?? null);
                } catch {
                  setFrameDoc(null);
                }
              }}
            />
          </div>
        </div>
      </AdminPanel>

      {/* Edit modal */}
      {target && section ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-navy/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit website text"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) cancelModal();
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="border-b border-line px-6 py-4">
              <p className="text-lg font-extrabold text-navy">
                {target.kind === "section"
                  ? section.title
                  : modalTitle(section.fields, target)}
              </p>
              <p className="mt-0.5 text-sm text-slate">
                Change the words, then save. Leave a box empty to keep the
                original text.
              </p>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {error ? <AdminAlert>{error}</AdminAlert> : null}
              <ModalBody
                section={section.fields}
                target={target}
                values={values}
                setField={setField}
                media={media}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-line px-6 py-4">
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={cancelModal}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className={primaryBtnClass}
                onClick={saveFromModal}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal content                                                              */
/* -------------------------------------------------------------------------- */

function modalTitle(fields: SiteField[], t: EditTarget): string {
  if (t.kind === "section") return "";
  const f = fields.find((x) => x.id === t.fieldId);
  if (!f) return "Edit text";
  if (t.kind === "item" && f.type === "list")
    return `${f.itemLabel} ${t.index + 1}`;
  return f.label;
}

function ModalBody({
  section,
  target,
  values,
  setField,
  media,
}: {
  section: SiteField[];
  target: EditTarget;
  values: Values;
  setField: (id: string, value: unknown) => void;
  media: MediaPick[];
}) {
  if (target.kind === "section") {
    return (
      <>
        {section.map((f) => (
          <FieldEditor
            key={f.id}
            field={f}
            value={values[f.id]}
            onChange={(v) => setField(f.id, v)}
            media={media}
          />
        ))}
      </>
    );
  }

  const field = section.find((f) => f.id === target.fieldId);
  if (!field)
    return (
      <p className="text-sm text-slate">This text can’t be edited here.</p>
    );

  if (target.kind === "item" && field.type === "list") {
    const items = (
      Array.isArray(values[field.id]) ? values[field.id] : []
    ) as ListItem[];
    const item = items[target.index];
    if (!item)
      return <p className="text-sm text-slate">This item no longer exists.</p>;
    return (
      <div className="space-y-3">
        {field.fields.map((sf) => (
          <SubFieldEditor
            key={sf.id}
            field={sf}
            value={item[sf.id]}
            onChange={(v) =>
              setField(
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
    );
  }

  return (
    <FieldEditor
      field={field}
      value={values[field.id]}
      onChange={(v) => setField(field.id, v)}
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
  if (field.type === "list") {
    const items = (Array.isArray(value) ? value : []) as ListItem[];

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
              className="rounded-2xl border border-line bg-mist/50 p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-navy">
                  {field.itemLabel} {index + 1}
                </p>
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
                    onClick={() =>
                      onChange(items.filter((_, i) => i !== index))
                    }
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

        {items.length < field.maxItems ? (
          <button
            type="button"
            className={`${secondaryBtnClass} mt-3`}
            onClick={() =>
              onChange([
                ...items,
                Object.fromEntries(
                  field.fields.map((sf) => [
                    sf.id,
                    sf.type === "lines" ? [] : "",
                  ]),
                ),
              ])
            }
          >
            + Add {field.itemLabel.toLowerCase()}
          </button>
        ) : (
          <p className="mt-3 text-xs text-slate">
            You reached the limit of {field.maxItems}.
          </p>
        )}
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
