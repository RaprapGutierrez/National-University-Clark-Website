"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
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
type MediaPick = { id: string; url: string; filename: string; mime_type: string | null };

export function SiteContentManager() {
  const [sectionId, setSectionId] = useState(SITE_SECTIONS[0].id);
  const [values, setValues] = useState<Values>({});
  const [customized, setCustomized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [media, setMedia] = useState<MediaPick[]>([]);

  const section = useMemo(
    () => SITE_SECTIONS.find((s) => s.id === sectionId)!,
    [sectionId],
  );
  const pages = useMemo(
    () => Array.from(new Set(SITE_SECTIONS.map((s) => s.page))),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      setInfo("");
      try {
        const res = await adminFetch(`/api/admin/site-content?id=${sectionId}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load this section.");
        if (!cancelled) {
          setValues(json.values as Values);
          setCustomized(Boolean(json.customized));
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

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

  function setField(id: string, value: unknown) {
    setValues((v) => ({ ...v, [id]: value }));
    setInfo("");
  }

  async function save() {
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
      if (!res.ok) throw new Error(json.error || "Could not save. Please try again.");
      setValues(json.values as Values);
      setCustomized(true);
      setInfo("Saved. The website shows your changes within a minute.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm("Go back to the original text for this section?")) return;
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reset.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website text"
          title="Edit what the website says"
          text="Pick a section, change the words, then save. If a box is left empty, the website keeps its original text."
        />

        <div className="mt-4 space-y-4">
          {pages.map((page) => (
            <div key={page}>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-royal">
                {page}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SITE_SECTIONS.filter((s) => s.page === page).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSectionId(s.id)}
                    className={
                      s.id === sectionId ? primaryBtnClass : secondaryBtnClass
                    }
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </AdminPanel>

      <AdminPanel className="admin-fade-delay">
        <AdminPanelTitle
          kicker={section.page}
          title={section.title}
          text={section.help}
        />

        {customized ? (
          <p className="mt-2 text-sm font-semibold text-royal">
            This section has your own text.
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate">
            This section still shows the original text.
          </p>
        )}

        {error ? <AdminAlert>{error}</AdminAlert> : null}
        {info ? <AdminAlert tone="success">{info}</AdminAlert> : null}

        {loading ? (
          <p className="mt-6 text-sm text-slate">Loading…</p>
        ) : (
          <div className="mt-6 space-y-6">
            {section.fields.map((f) => (
              <FieldEditor
                key={f.id}
                field={f}
                value={values[f.id]}
                onChange={(v) => setField(f.id, v)}
                media={media}
              />
            ))}

            <div className="flex flex-wrap gap-3 border-t border-line pt-5">
              <button
                type="button"
                className={primaryBtnClass}
                onClick={save}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
              {customized ? (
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
        )}
      </AdminPanel>
    </div>
  );
}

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
      onChange(items.map((item, i) => (i === index ? { ...item, [id]: v } : item)));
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
        {field.help ? <p className="mt-1 text-xs text-slate">{field.help}</p> : null}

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
                    onClick={() => onChange(items.filter((_, i) => i !== index))}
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
                  field.fields.map((sf) => [sf.id, sf.type === "lines" ? [] : ""]),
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
        {field.help ? <p className="mt-1 text-xs text-slate">{field.help}</p> : null}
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
      {field.help ? <p className="mt-1 text-xs text-slate">{field.help}</p> : null}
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
        {field.help ? <p className="mt-1 text-xs text-slate">{field.help}</p> : null}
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
