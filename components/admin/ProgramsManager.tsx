"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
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

type Outcome = string | { label: string; text: string };

type ProgramItem = {
  slug: string;
  title: string;
  text?: string;
  image?: string;
  about: string[];
  careers?: string[];
  mission?: string;
  vision?: string;
  objectives: string[];
  outcomes: Outcome[];
  accreditation: string[];
  cmsOnly: boolean;
  customized: boolean;
  hidden: boolean;
};

type School = { slug: string; title: string };
type MediaPick = { id: string; url: string; filename: string; mime_type: string | null };

/** What the form edits. Outcomes always have a label (can be empty) and a text. */
type Draft = {
  title: string;
  text: string;
  image: string;
  about: string[];
  careers: string[];
  mission: string;
  vision: string;
  objectives: string[];
  outcomes: { label: string; text: string }[];
  accreditation: string[];
};

const PLACEHOLDER = /^Add /;

function toDraft(p?: ProgramItem): Draft {
  const clean = (list?: string[]) => (list ?? []).filter((s) => !PLACEHOLDER.test(s));
  return {
    title: p?.title ?? "",
    text: p?.text ?? "",
    image: p?.image ?? "",
    about: clean(p?.about),
    careers: p?.careers ?? [],
    mission: p?.mission ?? "",
    vision: p?.vision ?? "",
    objectives: clean(p?.objectives),
    outcomes: (p?.outcomes ?? [])
      .map((o) => (typeof o === "string" ? { label: "", text: o } : o))
      .filter((o) => !PLACEHOLDER.test(o.text)),
    accreditation: clean(p?.accreditation),
  };
}

function toPayload(d: Draft) {
  return {
    ...d,
    outcomes: d.outcomes
      .filter((o) => o.text.trim())
      .map((o) => (o.label.trim() ? { label: o.label, text: o.text } : o.text)),
  };
}

export function ProgramsManager() {
  const [schools, setSchools] = useState<School[]>([]);
  const [programs, setPrograms] = useState<Record<string, ProgramItem[]>>({});
  const [schoolSlug, setSchoolSlug] = useState("");
  const [editing, setEditing] = useState<ProgramItem | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(toDraft());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [media, setMedia] = useState<MediaPick[]>([]);
  const [dragSlug, setDragSlug] = useState<string | null>(null);
  const [overSlug, setOverSlug] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ p: ProgramItem; mode: "reset" | "hide" | "remove" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/programs");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load programs.");
      setSchools(json.schools as School[]);
      setPrograms(json.programs as Record<string, ProgramItem[]>);
      setSchoolSlug((current) => current || (json.schools as School[])[0]?.slug || "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load programs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    adminFetch("/api/media?limit=60")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json?.items) return;
        setMedia(
          (json.items as MediaPick[]).filter((m) => m.mime_type?.startsWith("image/")),
        );
      })
      .catch(() => undefined);
  }, [load]);

  const list = programs[schoolSlug] ?? [];
  const school = schools.find((s) => s.slug === schoolSlug);

  function open(p: ProgramItem | "new") {
    setEditing(p);
    setDraft(toDraft(p === "new" ? undefined : p));
    setError("");
    setInfo("");
  }

  function patch<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setInfo("");
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const isNew = editing === "new";
      const res = await adminFetch("/api/admin/programs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school: schoolSlug,
          slug: isNew ? "" : editing.slug,
          isNew,
          data: toPayload(draft),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save. Please try again.");
      await load();
      setEditing(null);
      setInfo("Saved. The website shows your changes within a minute.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function change(p: ProgramItem, mode: "reset" | "hide" | "remove") {
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch(
        `/api/admin/programs?school=${schoolSlug}&slug=${p.slug}&mode=${mode}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not do that.");
      await load();
      setEditing(null);
      setPendingDelete(null);
      setInfo(
        mode === "remove"
          ? "Deleted successfully."
          : mode === "hide"
            ? "Hidden from the website."
            : "Back to the original.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not do that.");
    } finally {
      setSaving(false);
    }
  }

  async function persistOrder(nextVisible: ProgramItem[]) {
    const previous = programs[schoolSlug] ?? [];
    const hidden = previous.filter((p) => p.hidden);
    const next = [...nextVisible, ...hidden];
    setPrograms((m) => ({ ...m, [schoolSlug]: next }));
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch("/api/admin/programs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school: schoolSlug,
          action: "reorder",
          order: nextVisible.map((p) => p.slug),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save the new order.");
      setInfo("Order saved. The website will show this order.");
    } catch (e) {
      setPrograms((m) => ({ ...m, [schoolSlug]: previous }));
      setError(e instanceof Error ? e.message : "Could not save the new order.");
    } finally {
      setSaving(false);
      setDragSlug(null);
      setOverSlug(null);
    }
  }

  function moveProgram(slug: string, dir: -1 | 1) {
    const visible = list.filter((p) => !p.hidden);
    const index = visible.findIndex((p) => p.slug === slug);
    const to = index + dir;
    if (index < 0 || to < 0 || to >= visible.length) return;
    const next = [...visible];
    [next[index], next[to]] = [next[to], next[index]];
    void persistOrder(next);
  }

  function dropProgram(targetSlug: string) {
    if (!dragSlug || dragSlug === targetSlug) return;
    const visible = list.filter((p) => !p.hidden);
    const from = visible.findIndex((p) => p.slug === dragSlug);
    const to = visible.findIndex((p) => p.slug === targetSlug);
    if (from < 0 || to < 0) return;
    const next = [...visible];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    void persistOrder(next);
  }

  return (
    <div className="space-y-8">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="School"
          title="Choose a school"
          text="Pick a school, then add or edit its strands and programs below."
        />
        {error ? <AdminAlert>{error}</AdminAlert> : null}
        {info ? <AdminAlert tone="success">{info}</AdminAlert> : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {schools.map((s) => (
            <button
              key={s.slug}
              type="button"
              className={s.slug === schoolSlug ? primaryBtnClass : secondaryBtnClass}
              onClick={() => {
                setSchoolSlug(s.slug);
                setEditing(null);
                setInfo("");
              }}
            >
              {s.title}
            </button>
          ))}
        </div>
      </AdminPanel>

      {editing === null ? (
        <AdminPanel className="admin-fade-delay">
          <AdminPanelTitle
            kicker={school?.title ?? "School"}
            title="What this school offers"
            text="Click Edit to change the words, or add a new one."
          />
          {loading ? (
            <div className="mt-5 space-y-3" aria-busy="true" aria-label="Loading programs">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-mist"
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {list.length === 0 ? (
                <div className="rounded-2xl bg-mist/70 px-5 py-8 text-center">
                  <p className="text-base font-extrabold text-navy">
                    No programs yet
                  </p>
                  <p className="mt-1 text-sm text-slate">
                    Add the first strand or program for this school.
                  </p>
                </div>
              ) : null}
              {list.map((p) => {
                const visible = list.filter((x) => !x.hidden);
                const vIndex = visible.findIndex((x) => x.slug === p.slug);
                const isOver = overSlug === p.slug && dragSlug !== p.slug;
                return (
                <div
                  key={p.slug}
                  draggable={!p.hidden && !saving && editing === null}
                  onDragStart={() => {
                    if (p.hidden || saving) return;
                    setDragSlug(p.slug);
                  }}
                  onDragOver={(e) => {
                    if (!dragSlug || p.hidden) return;
                    e.preventDefault();
                    setOverSlug(p.slug);
                  }}
                  onDragLeave={() => setOverSlug((cur) => (cur === p.slug ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!p.hidden) dropProgram(p.slug);
                  }}
                  onDragEnd={() => {
                    setDragSlug(null);
                    setOverSlug(null);
                  }}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4 transition ${
                    isOver ? "border-gold bg-gold/10" : "border-line"
                  } ${dragSlug === p.slug ? "opacity-60" : ""}`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {!p.hidden ? (
                      <button
                        type="button"
                        className="mt-0.5 cursor-grab rounded-lg border border-line px-2 py-1 text-slate hover:bg-mist active:cursor-grabbing"
                        aria-label={`Drag to reorder ${p.title}`}
                        title="Drag to reorder"
                        disabled={saving}
                        onClick={(e) => e.preventDefault()}
                      >
                        ⋮⋮
                      </button>
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-extrabold text-navy">{p.title}</p>
                      {p.text ? <p className="text-sm text-slate">{p.text}</p> : null}
                      <p className="mt-1 flex flex-wrap gap-2 text-xs font-bold">
                        {p.cmsOnly ? (
                          <span className="rounded-full bg-gold/30 px-2 py-0.5 text-navy">New</span>
                        ) : null}
                        {p.customized && !p.cmsOnly && !p.hidden ? (
                          <span className="rounded-full bg-royal/10 px-2 py-0.5 text-royal">
                            Edited
                          </span>
                        ) : null}
                        {p.hidden ? (
                          <span className="rounded-full bg-slate/15 px-2 py-0.5 text-slate">
                            Hidden
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!p.hidden ? (
                      <>
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          aria-label={`Move ${p.title} up`}
                          disabled={saving || vIndex <= 0}
                          onClick={() => moveProgram(p.slug, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          aria-label={`Move ${p.title} down`}
                          disabled={saving || vIndex < 0 || vIndex >= visible.length - 1}
                          onClick={() => moveProgram(p.slug, 1)}
                        >
                          ↓
                        </button>
                      </>
                    ) : null}
                    {p.hidden ? (
                      <button
                        type="button"
                        className={secondaryBtnClass}
                        onClick={() => change(p, "reset")}
                        disabled={saving}
                      >
                        Show again
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={secondaryBtnClass}
                        onClick={() => open(p)}
                        disabled={saving}
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              );})}
              <p className="text-xs text-slate">
                Drag a program to reorder it, or use the up/down buttons. The order is saved automatically and shown on the website.
              </p>
              <button type="button" className={primaryBtnClass} onClick={() => open("new")} disabled={saving}>
                + Add a program or strand
              </button>
            </div>
          )}
        </AdminPanel>
      ) : (
        <AdminPanel className="admin-fade-delay">
          <AdminPanelTitle
            kicker={school?.title ?? "School"}
            title={editing === "new" ? "New program or strand" : `Edit ${editing.title}`}
            text="Empty lists are simply not shown on the website."
          />

          <div className="mt-6 space-y-6">
            <label className={labelClass}>
              Name
              <input
                className={`${fieldClass} mt-1`}
                type="text"
                value={draft.title}
                maxLength={120}
                onChange={(e) => patch("title", e.target.value)}
              />
            </label>

            <label className={labelClass}>
              Short line under the name
              <input
                className={`${fieldClass} mt-1`}
                type="text"
                value={draft.text}
                maxLength={200}
                placeholder="For example: Accountancy, Business and Management"
                onChange={(e) => patch("text", e.target.value)}
              />
            </label>

            <ImagePicker
              value={draft.image}
              onChange={(v) => patch("image", v)}
              media={media}
            />

            <StringList
              label="About the program (paragraphs)"
              itemLabel="Paragraph"
              multiline
              items={draft.about}
              onChange={(v) => patch("about", v)}
            />
            <StringList
              label="Career opportunities"
              itemLabel="Career"
              items={draft.careers}
              onChange={(v) => patch("careers", v)}
            />

            <label className={labelClass}>
              Mission (optional)
              <textarea
                className={`${fieldClass} mt-1 min-h-24`}
                value={draft.mission}
                onChange={(e) => patch("mission", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Vision (optional)
              <textarea
                className={`${fieldClass} mt-1 min-h-24`}
                value={draft.vision}
                onChange={(e) => patch("vision", e.target.value)}
              />
            </label>

            <StringList
              label="Educational objectives"
              itemLabel="Objective"
              multiline
              items={draft.objectives}
              onChange={(v) => patch("objectives", v)}
            />

            <OutcomeList
              items={draft.outcomes}
              onChange={(v) => patch("outcomes", v)}
            />

            <StringList
              label="Accreditation"
              itemLabel="Line"
              help='Write the body first, then details after a dot, like: PACUCOA · Level III · valid until 2028'
              items={draft.accreditation}
              onChange={(v) => patch("accreditation", v)}
            />

            <div className="flex flex-wrap gap-3 border-t border-line pt-5">
              <button
                type="button"
                className={primaryBtnClass}
                onClick={save}
                disabled={saving || !draft.title.trim()}
              >
                {saving ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => setEditing(null)}
                disabled={saving}
              >
                Cancel
              </button>
              {editing !== "new" && editing.cmsOnly ? (
                <button
                  type="button"
                  className={dangerBtnClass}
                  onClick={() => setPendingDelete({ p: editing, mode: "remove" })}
                  disabled={saving}
                >
                  Delete
                </button>
              ) : null}
              {editing !== "new" && !editing.cmsOnly ? (
                <>
                  {editing.customized ? (
                    <button
                      type="button"
                      className={secondaryBtnClass}
                      onClick={() => setPendingDelete({ p: editing, mode: "reset" })}
                      disabled={saving}
                    >
                      Use original
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={dangerBtnClass}
                    onClick={() => setPendingDelete({ p: editing, mode: "hide" })}
                    disabled={saving}
                  >
                    Hide from website
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </AdminPanel>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title={pendingDelete?.mode === "remove" ? "Confirm Deletion" : pendingDelete?.mode === "hide" ? "Confirm Hide" : "Confirm Reset"}
        itemName={pendingDelete?.p.title}
        message={
          pendingDelete?.mode === "remove"
            ? "Are you sure you want to delete this item? This action cannot be undone."
            : pendingDelete?.mode === "hide"
              ? "Are you sure you want to hide this program from the website? You can show it again later."
              : "Go back to the original version of this program? Your changes will be removed."
        }
        confirmLabel={pendingDelete?.mode === "remove" ? "Delete" : pendingDelete?.mode === "hide" ? "Hide" : "Use original"}
        cancelLabel="Cancel"
        busy={saving && !!pendingDelete}
        onCancel={() => { if (!saving) setPendingDelete(null); }}
        onConfirm={() => { if (pendingDelete) void change(pendingDelete.p, pendingDelete.mode); }}
      />
    </div>
  );
}

function StringList({
  label,
  itemLabel,
  items,
  onChange,
  multiline = false,
  help,
}: {
  label: string;
  itemLabel: string;
  items: string[];
  onChange: (items: string[]) => void;
  multiline?: boolean;
  help?: string;
}) {
  function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next);
  }
  return (
    <div>
      <p className={labelClass}>{label}</p>
      {help ? <p className="mt-1 text-xs text-slate">{help}</p> : null}
      <div className="mt-2 space-y-2">
        {items.map((item, index) => (
          <div key={index} className="flex gap-2">
            {multiline ? (
              <textarea
                className={`${fieldClass} min-h-20 flex-1`}
                value={item}
                onChange={(e) =>
                  onChange(items.map((v, i) => (i === index ? e.target.value : v)))
                }
              />
            ) : (
              <input
                className={`${fieldClass} flex-1`}
                type="text"
                value={item}
                onChange={(e) =>
                  onChange(items.map((v, i) => (i === index ? e.target.value : v)))
                }
              />
            )}
            <div className="flex flex-col gap-1">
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
                aria-label="Remove"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={`${secondaryBtnClass} mt-2`}
        onClick={() => onChange([...items, ""])}
      >
        + Add {itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

function OutcomeList({
  items,
  onChange,
}: {
  items: { label: string; text: string }[];
  onChange: (items: { label: string; text: string }[]) => void;
}) {
  function update(index: number, key: "label" | "text", value: string) {
    onChange(items.map((o, i) => (i === index ? { ...o, [key]: value } : o)));
  }
  return (
    <div>
      <p className={labelClass}>Program outcomes</p>
      <p className="mt-1 text-xs text-slate">
        The title is optional. If you leave it empty, the website numbers them Outcome 01, 02 and so on.
      </p>
      <div className="mt-2 space-y-3">
        {items.map((o, index) => (
          <div key={index} className="rounded-2xl border border-line bg-mist/50 p-3">
            <input
              className={fieldClass}
              type="text"
              placeholder="Title (optional)"
              value={o.label}
              onChange={(e) => update(index, "label", e.target.value)}
            />
            <textarea
              className={`${fieldClass} mt-2 min-h-20`}
              placeholder="What the graduate can do"
              value={o.text}
              onChange={(e) => update(index, "text", e.target.value)}
            />
            <button
              type="button"
              className={`${dangerBtnClass} mt-2`}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={`${secondaryBtnClass} mt-2`}
        onClick={() => onChange([...items, { label: "", text: "" }])}
      >
        + Add outcome
      </button>
    </div>
  );
}

function ImagePicker({
  value,
  onChange,
  media,
}: {
  value: string;
  onChange: (value: string) => void;
  media: MediaPick[];
}) {
  const [picking, setPicking] = useState(false);
  return (
    <div>
      <p className={labelClass}>Picture (optional)</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {value ? (
          <Image
            src={value}
            alt=""
            width={96}
            height={64}
            unoptimized
            className="h-16 w-24 rounded-lg border border-line bg-white object-contain"
          />
        ) : (
          <span className="grid h-16 w-24 place-items-center rounded-lg border border-dashed border-line text-xs text-slate">
            No picture
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={fieldClass}
            type="text"
            placeholder="/program-abm.png or https://…"
            value={value}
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
              No photos in the media library yet. Upload some in Photos first.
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
