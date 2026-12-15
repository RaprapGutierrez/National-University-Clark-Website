"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin/admin-fetch";
import type {
  EditableMenu,
  MenuEntry,
  MenuGroupEdit,
  MenuLink,
  MenuMain,
} from "@/lib/nav-menu";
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

const LIMITS = { main: 8, groups: 8, items: 20, links: 10 };

function moved<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const to = index + dir;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

function replaced<T>(list: T[], index: number, value: T): T[] {
  return list.map((x, i) => (i === index ? value : x));
}

function removed<T>(list: T[], index: number): T[] {
  return list.filter((_, i) => i !== index);
}

function Controls({
  index,
  count,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        className={secondaryBtnClass}
        onClick={() => onMove(-1)}
        disabled={index === 0}
        aria-label="Move up"
        title="Move up"
      >
        ↑
      </button>
      <button
        type="button"
        className={secondaryBtnClass}
        onClick={() => onMove(1)}
        disabled={index === count - 1}
        aria-label="Move down"
        title="Move down"
      >
        ↓
      </button>
      <button type="button" className={dangerBtnClass} onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={`${fieldClass} mt-1`}
        type="text"
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/** A simple list of links: a name and where it goes. */
function LinkList({
  items,
  max,
  noun,
  onChange,
}: {
  items: MenuLink[];
  max: number;
  noun: string;
  onChange: (items: MenuLink[]) => void;
}) {
  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-slate">
          Nothing here. Press “Add {noun}” to add one.
        </p>
      ) : null}
      {items.map((l, i) => (
        <div
          key={i}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-mist/50 p-3"
        >
          <div className="min-w-40 flex-1">
            <Field
              label="Name"
              value={l.label}
              max={60}
              onChange={(v) => onChange(replaced(items, i, { ...l, label: v }))}
            />
          </div>
          <div className="min-w-48 flex-[2]">
            <Field
              label="Link"
              value={l.href}
              placeholder="/page or https://…"
              onChange={(v) => onChange(replaced(items, i, { ...l, href: v }))}
            />
          </div>
          <Controls
            index={i}
            count={items.length}
            onMove={(d) => onChange(moved(items, i, d))}
            onRemove={() => onChange(removed(items, i))}
          />
        </div>
      ))}
      {items.length < max ? (
        <button
          type="button"
          className={secondaryBtnClass}
          onClick={() => onChange([...items, { label: "", href: "" }])}
        >
          + Add {noun}
        </button>
      ) : (
        <p className="text-xs text-slate">You reached the limit of {max}.</p>
      )}
    </div>
  );
}

function GroupEditor({
  group,
  onChange,
  onMove,
  onRemove,
  index,
  count,
}: {
  group: MenuGroupEdit;
  onChange: (g: MenuGroupEdit) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  index: number;
  count: number;
}) {
  const items = group.items;
  const setItems = (next: MenuEntry[]) => onChange({ ...group, items: next });

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1">
          <Field
            label="Heading (optional)"
            value={group.title}
            max={60}
            placeholder="Leave empty for a plain list"
            onChange={(v) => onChange({ ...group, title: v })}
          />
        </div>
        <div className="min-w-48 flex-[2]">
          <Field
            label="Heading link (optional)"
            value={group.href}
            placeholder="/page or https://…"
            onChange={(v) => onChange({ ...group, href: v })}
          />
        </div>
        <Controls
          index={index}
          count={count}
          onMove={onMove}
          onRemove={onRemove}
        />
      </div>

      <div className="mt-4 space-y-3">
        {items.map((it, i) => (
          <div key={i} className="rounded-xl border border-line bg-mist/50 p-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-40 flex-1">
                <Field
                  label="Name"
                  value={it.label}
                  max={80}
                  onChange={(v) =>
                    setItems(replaced(items, i, { ...it, label: v }))
                  }
                />
              </div>
              <div className="min-w-48 flex-[2]">
                <Field
                  label="Link"
                  value={it.href}
                  placeholder="/page or https://…"
                  onChange={(v) =>
                    setItems(replaced(items, i, { ...it, href: v }))
                  }
                />
              </div>
              <Controls
                index={i}
                count={items.length}
                onMove={(d) => setItems(moved(items, i, d))}
                onRemove={() => setItems(removed(items, i))}
              />
            </div>
            <div className="mt-3">
              <Field
                label="Small text under the name (optional)"
                value={it.sub}
                max={120}
                onChange={(v) =>
                  setItems(replaced(items, i, { ...it, sub: v }))
                }
              />
            </div>
          </div>
        ))}
        {items.length < LIMITS.items ? (
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() =>
              setItems([...items, { label: "", href: "", sub: "" }])
            }
          >
            + Add a link to this list
          </button>
        ) : (
          <p className="text-xs text-slate">
            You reached the limit of {LIMITS.items}.
          </p>
        )}
      </div>
    </div>
  );
}

function MainEditor({
  item,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  item: MenuMain;
  index: number;
  count: number;
  onChange: (m: MenuMain) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const groups = item.groups;
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const setGroups = (next: MenuGroupEdit[]) =>
    onChange({ ...item, groups: next });

  return (
    <div className="rounded-2xl border border-line bg-mist/50 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <span className="mb-2 grid size-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-extrabold text-gold">
          {index + 1}
        </span>
        <div className="min-w-40 flex-1">
          <Field
            label="Name in the bar"
            value={item.title}
            max={40}
            onChange={(v) => onChange({ ...item, title: v })}
          />
        </div>
        <div className="min-w-48 flex-[2]">
          <Field
            label="Where it goes"
            value={item.href}
            placeholder="/page or https://…"
            onChange={(v) => onChange({ ...item, href: v })}
          />
        </div>
        <Controls
          index={index}
          count={count}
          onMove={onMove}
          onRemove={onRemove}
        />
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-3 text-sm font-bold text-royal underline-offset-4 hover:underline"
      >
        {open ? "▴ Hide the dropdown" : "▾ Edit the dropdown"} ·{" "}
        {total === 0
          ? "no links yet"
          : `${total} link${total === 1 ? "" : "s"}`}
      </button>

      {open ? (
        <div className="mt-3 space-y-4">
          <p className="text-xs text-slate">
            The dropdown opens when someone points at this item. Use headings to
            split it into groups, or leave the headings empty for one plain
            list.
          </p>
          {groups.map((g, gi) => (
            <GroupEditor
              key={gi}
              group={g}
              index={gi}
              count={groups.length}
              onChange={(next) => setGroups(replaced(groups, gi, next))}
              onMove={(d) => setGroups(moved(groups, gi, d))}
              onRemove={() => setGroups(removed(groups, gi))}
            />
          ))}
          {groups.length < LIMITS.groups ? (
            <button
              type="button"
              className={secondaryBtnClass}
              onClick={() =>
                setGroups([...groups, { title: "", href: "", items: [] }])
              }
            >
              + Add a group of links
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function MenuEditor() {
  const [menu, setMenu] = useState<EditableMenu | null>(null);
  const [saved, setSaved] = useState<EditableMenu | null>(null);
  const [customized, setCustomized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(menu) !== JSON.stringify(saved),
    [menu, saved],
  );

  useEffect(() => {
    let cancelled = false;
    adminFetch("/api/admin/site-menu")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load the menu.");
        if (cancelled) return;
        setMenu(json.menu as EditableMenu);
        setSaved(json.menu as EditableMenu);
        setCustomized(Boolean(json.customized));
      })
      .catch((e) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Could not load.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Warn before closing the tab with changes that are not saved
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit(fn: (m: EditableMenu) => EditableMenu) {
    setMenu((m) => (m ? fn(m) : m));
    setInfo("");
    setError("");
  }

  async function save() {
    if (!menu) return;
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch("/api/admin/site-menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menu }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Could not save. Please try again.");
      setMenu(json.menu as EditableMenu);
      setSaved(json.menu as EditableMenu);
      setCustomized(true);
      setInfo("Saved. The menu changes on every page of the website.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const res = await adminFetch("/api/admin/site-menu", {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not reset.");
      setMenu(json.menu as EditableMenu);
      setSaved(json.menu as EditableMenu);
      setCustomized(false);
      setConfirmReset(false);
      setInfo("Back to the original menu.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reset.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Website editor"
          title="Menu"
          text="Change the links in the menu bar at the top of the website. The menu is the same on every page, so it can’t be clicked in the live view and is edited here."
        />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href="/admin/site" className={secondaryBtnClass}>
            ← Back to the Website editor
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={secondaryBtnClass}
          >
            Open the live site ↗
          </a>
          {customized ? (
            <span className="rounded-full bg-royal/10 px-3 py-1 text-xs font-bold text-royal">
              You have edited the menu
            </span>
          ) : (
            <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold text-slate">
              Showing the original menu
            </span>
          )}
          {dirty ? (
            <span className="rounded-full bg-gold/30 px-3 py-1 text-xs font-bold text-navy">
              Not saved yet
            </span>
          ) : null}
        </div>
        {error ? <AdminAlert>{error}</AdminAlert> : null}
      </AdminPanel>

      {loading ? (
        <p className="text-sm text-slate">Loading…</p>
      ) : menu ? (
        <>
          <AdminPanel>
            <AdminPanelTitle
              kicker="1"
              title="Main menu"
              text="The big links in the bar, such as Academics and Admissions. Each one can open a dropdown."
            />
            <div className="mt-4 space-y-4">
              {menu.main.map((m, i) => (
                <MainEditor
                  key={i}
                  item={m}
                  index={i}
                  count={menu.main.length}
                  onChange={(next) =>
                    edit((x) => ({ ...x, main: replaced(x.main, i, next) }))
                  }
                  onMove={(d) =>
                    edit((x) => ({ ...x, main: moved(x.main, i, d) }))
                  }
                  onRemove={() =>
                    edit((x) => ({ ...x, main: removed(x.main, i) }))
                  }
                />
              ))}
              {menu.main.length < LIMITS.main ? (
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() =>
                    edit((x) => ({
                      ...x,
                      main: [...x.main, { title: "", href: "", groups: [] }],
                    }))
                  }
                >
                  + Add a main menu item
                </button>
              ) : (
                <p className="text-xs text-slate">
                  You reached the limit of {LIMITS.main}.
                </p>
              )}
            </div>
          </AdminPanel>

          <AdminPanel>
            <AdminPanelTitle
              kicker="2"
              title="More links in the bar"
              text="Simple links that sit after the main menu, such as Research, Alumni and News."
            />
            <div className="mt-4">
              <LinkList
                items={menu.extra}
                max={LIMITS.links}
                noun="link"
                onChange={(next) => edit((x) => ({ ...x, extra: next }))}
              />
            </div>
          </AdminPanel>

          <AdminPanel>
            <AdminPanelTitle
              kicker="3"
              title="Top strip"
              text="The small dark strip above the menu on computers, and the “University” list on phones."
            />
            <div className="mt-4">
              <LinkList
                items={menu.utility}
                max={LIMITS.links}
                noun="link"
                onChange={(next) => edit((x) => ({ ...x, utility: next }))}
              />
            </div>
          </AdminPanel>

          <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lg backdrop-blur">
            <p className="min-w-0 text-sm" aria-live="polite">
              {saving ? (
                <span className="text-slate">Saving…</span>
              ) : info ? (
                <span className="font-semibold text-emerald-700">✓ {info}</span>
              ) : dirty ? (
                <span className="font-semibold text-navy">
                  You have changes that are not saved.
                </span>
              ) : (
                <span className="text-slate">No changes yet.</span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {dirty ? (
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => {
                    setMenu(saved);
                    setInfo("");
                  }}
                  disabled={saving}
                >
                  Undo changes
                </button>
              ) : null}
              {customized ? (
                <button
                  type="button"
                  className={dangerBtnClass}
                  onClick={() => setConfirmReset(true)}
                  disabled={saving}
                >
                  Use original menu
                </button>
              ) : null}
              <button
                type="button"
                className={primaryBtnClass}
                onClick={save}
                disabled={saving || !dirty}
              >
                {saving ? "Saving…" : "Save menu"}
              </button>
            </div>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={confirmReset}
        title="Confirm Reset"
        message="Go back to the original menu? Your own menu will be removed. This action cannot be undone."
        confirmLabel="Use original menu"
        cancelLabel="Cancel"
        busy={saving}
        onCancel={() => { if (!saving) setConfirmReset(false); }}
        onConfirm={() => { void reset(); }}
      />
    </div>
  );
}
