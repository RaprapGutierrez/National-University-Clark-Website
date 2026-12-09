"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
import {
  AdminAlert,
  dangerBtnClass,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";
import { BLOCK_SPECS, type BlockField, type BlockSpec } from "@/lib/cms/block-specs";

type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};

type RawBlock = Record<string, unknown> & { type: string };
type Draft = Record<string, unknown>;

/* -------------------------------------------------------------------------- */
/*  Block <-> form                                                             */
/* -------------------------------------------------------------------------- */

function fieldToDraft(f: BlockField, value: unknown) {
  if (f.kind === "lines") return Array.isArray(value) ? value.join("\n") : "";
  if (f.kind === "bool") return value === true;
  return typeof value === "string" ? value : "";
}

function fieldFromDraft(f: BlockField, value: unknown) {
  if (f.kind === "lines") {
    return String(value ?? "")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
  }
  if (f.kind === "bool") return value === true;
  return String(value ?? "");
}

function toDraft(block: RawBlock, spec: BlockSpec): Draft {
  const draft: Draft = {};
  for (const f of spec.fields) draft[f.id] = fieldToDraft(f, block[f.id]);
  if (spec.items) {
    const items = Array.isArray(block.items) ? block.items : [];
    draft.items = items.map((item) => {
      const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const o: Draft = {};
      for (const f of spec.items!.fields) o[f.id] = fieldToDraft(f, rec[f.id]);
      return o;
    });
  }
  return draft;
}

function fromDraft(draft: Draft, spec: BlockSpec, type: string): RawBlock {
  const block: RawBlock = { type };
  for (const f of spec.fields) block[f.id] = fieldFromDraft(f, draft[f.id]);
  if (spec.items) {
    const items = Array.isArray(draft.items) ? (draft.items as Draft[]) : [];
    block.items = items.map((item) => {
      const o: Record<string, unknown> = {};
      for (const f of spec.items!.fields) o[f.id] = fieldFromDraft(f, item[f.id]);
      return o;
    });
  }
  return block;
}

/* -------------------------------------------------------------------------- */
/*  Small inputs                                                               */
/* -------------------------------------------------------------------------- */

function ImageField({
  field,
  value,
  onChange,
  media,
}: {
  field: BlockField;
  value: string;
  onChange: (v: string) => void;
  media: MediaPick[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className={labelClass}>{field.label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt=""
            className="h-16 w-24 shrink-0 rounded-lg border border-line bg-white object-cover"
          />
        ) : (
          <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg border border-dashed border-line text-xs text-slate">
            No photo
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={fieldClass}
            type="text"
            value={value}
            placeholder="/photo.jpg or https://…"
            onChange={(e) => onChange(e.target.value)}
          />
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close library" : "Choose from the media library"}
          </button>
        </div>
      </div>
      {open ? (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {media.length === 0 ? (
            <p className="col-span-full text-sm text-slate">
              No photos in the media library yet. Upload some in Photos first.
            </p>
          ) : (
            media.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.filename}
                onClick={() => {
                  onChange(m.url);
                  setOpen(false);
                }}
                className="overflow-hidden rounded-lg border-2 border-line bg-white hover:border-gold"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.filename} className="h-16 w-full object-cover" />
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
  media,
}: {
  field: BlockField;
  value: unknown;
  onChange: (v: unknown) => void;
  media: MediaPick[];
}) {
  if (field.kind === "image") {
    return (
      <ImageField
        field={field}
        value={String(value ?? "")}
        onChange={onChange}
        media={media}
      />
    );
  }
  if (field.kind === "bool") {
    return (
      <label className="flex items-center gap-2 text-sm font-bold text-navy">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
        {field.label}
      </label>
    );
  }
  if (field.kind === "tone") {
    return (
      <label className={labelClass}>
        {field.label}
        <select
          className={`${fieldClass} mt-1`}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">None</option>
          <option value="gold">Gold</option>
          <option value="silver">Silver</option>
          <option value="bronze">Bronze</option>
        </select>
      </label>
    );
  }
  const multi = field.kind === "area" || field.kind === "lines";
  return (
    <label className={labelClass}>
      {field.label}
      {multi ? (
        <textarea
          className={`${fieldClass} mt-1 ${field.kind === "lines" ? "min-h-40" : "min-h-24"}`}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={`${fieldClass} mt-1`}
          type="text"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {field.help ? (
        <span className="mt-1 block text-xs font-normal text-slate">{field.help}</span>
      ) : null}
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  One block                                                                  */
/* -------------------------------------------------------------------------- */

function BlockForm({
  spec,
  draft,
  onChange,
  media,
}: {
  spec: BlockSpec;
  draft: Draft;
  onChange: (next: Draft) => void;
  media: MediaPick[];
}) {
  const items = Array.isArray(draft.items) ? (draft.items as Draft[]) : [];

  function setItems(next: Draft[]) {
    onChange({ ...draft, items: next });
  }

  function emptyItem(): Draft {
    const o: Draft = {};
    for (const f of spec.items!.fields) o[f.id] = fieldToDraft(f, undefined);
    return o;
  }

  function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    setItems(next);
  }

  return (
    <div className="space-y-4">
      {spec.fields.map((f) => (
        <FieldInput
          key={f.id}
          field={f}
          value={draft[f.id]}
          media={media}
          onChange={(v) => onChange({ ...draft, [f.id]: v })}
        />
      ))}

      {spec.items ? (
        <div>
          <p className={labelClass}>{spec.items.itemLabel}s</p>
          <div className="mt-2 space-y-3">
            {items.map((item, index) => (
              <div
                key={index}
                className="space-y-3 rounded-2xl border border-line bg-mist/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-navy">
                    {spec.items!.itemLabel} {index + 1}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={secondaryBtnClass}
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={secondaryBtnClass}
                      aria-label="Move down"
                      disabled={index === items.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className={dangerBtnClass}
                      onClick={() => setItems(items.filter((_, i) => i !== index))}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                {spec.items!.fields.map((f) => (
                  <FieldInput
                    key={f.id}
                    field={f}
                    value={item[f.id]}
                    media={media}
                    onChange={(v) =>
                      setItems(items.map((it, i) => (i === index ? { ...it, [f.id]: v } : it)))
                    }
                  />
                ))}
              </div>
            ))}
          </div>
          {items.length < spec.items.max ? (
            <button
              type="button"
              className={`${secondaryBtnClass} mt-3`}
              onClick={() => setItems([...items, emptyItem()])}
            >
              + Add {spec.items.itemLabel.toLowerCase()}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Popup                                                                      */
/* -------------------------------------------------------------------------- */

export function BlocksEditModal({
  contentKey,
  start,
  end,
  media,
  onClose,
  onSaved,
}: {
  contentKey: string;
  start: number;
  end: number;
  media: MediaPick[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [blocks, setBlocks] = useState<RawBlock[] | null>(null);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    adminFetch(`/api/admin/blocks?key=${encodeURIComponent(contentKey)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load this section.");
        if (cancelled) return;
        const all = json.blocks as RawBlock[];
        const next: Record<number, Draft> = {};
        for (let i = start; i <= end && i < all.length; i++) {
          const spec = BLOCK_SPECS[all[i].type];
          if (spec) next[i] = toDraft(all[i], spec);
        }
        setBlocks(all);
        setDrafts(next);
      })
      .catch((e) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Could not load this section.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [contentKey, start, end]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  async function save() {
    if (!blocks) return;
    setSaving(true);
    setError("");
    try {
      const next = blocks.map((b, i) => {
        const spec = BLOCK_SPECS[b.type];
        return spec && drafts[i] ? fromDraft(drafts[i], spec, b.type) : b;
      });
      const res = await adminFetch("/api/admin/blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: contentKey, blocks: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save. Please try again.");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  const shown = blocks
    ? blocks.map((b, i) => ({ b, i })).filter(({ i }) => i >= start && i <= end)
    : [];

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-navy/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit this section"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="border-b border-line px-6 py-4">
          <p className="text-lg font-extrabold text-navy">Edit this section</p>
          <p className="mt-0.5 text-sm text-slate">
            The words and photos of this part of the page are together here. Save once.
          </p>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-5">
          {error ? <AdminAlert>{error}</AdminAlert> : null}
          {loading ? <p className="text-sm text-slate">Loading…</p> : null}

          {shown.map(({ b, i }) => {
            const spec = BLOCK_SPECS[b.type];
            return (
              <section key={i} className="space-y-4">
                <p className="border-b border-line pb-2 text-xs font-bold uppercase tracking-[0.16em] text-royal">
                  {spec ? spec.label : "This part"}
                </p>
                {spec && drafts[i] ? (
                  <BlockForm
                    spec={spec}
                    draft={drafts[i]}
                    media={media}
                    onChange={(next) => setDrafts((d) => ({ ...d, [i]: next }))}
                  />
                ) : (
                  <p className="text-sm text-slate">
                    This part can only be changed in the Content area.
                  </p>
                )}
              </section>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            className={primaryBtnClass}
            onClick={save}
            disabled={saving || loading || !blocks}
          >
            {saving ? "Saving…" : "Save section"}
          </button>
        </div>
      </div>
    </div>
  );
}
