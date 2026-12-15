"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { useEffect, useState, useTransition } from "react";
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

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export function CategoriesManager() {
  const [items, setItems] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    const res = await adminFetch("/api/cms/categories");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load categories");
    setItems(data.items as Category[]);
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
    });
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      <AdminPanel>
        <AdminPanelTitle
          kicker="Taxonomy"
          title={editingId ? "Edit category" : "Add a category"}
          text="Categories help Editors organize stories. Visitors see the category label on news and events."
        />
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              setError(null);
              setInfo(null);
              const res = await adminFetch(
                editingId
                  ? `/api/cms/categories/${editingId}`
                  : "/api/cms/categories",
                {
                  method: editingId ? "PATCH" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name,
                    description: description || null,
                  }),
                },
              );
              const data = await res.json();
              if (!res.ok) {
                setError(data.error || "Could not save category");
                return;
              }
              resetForm();
              setInfo(editingId ? "Category updated." : "Category added.");
              await load();
            });
          }}
        >
          <label className={labelClass}>
            Name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClass}
              placeholder="Campus"
            />
          </label>
          <label className={labelClass}>
            Short description (optional)
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={fieldClass}
              placeholder="General campus updates"
            />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" disabled={pending} className={primaryBtnClass}>
              {pending ? "Saving" : editingId ? "Save changes" : "Add category"}
            </button>
            {editingId ? (
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={resetForm}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
        {error ? (
          <div className="mt-4">
            <AdminAlert>{error}</AdminAlert>
          </div>
        ) : null}
        {info ? (
          <div className="mt-4">
            <AdminAlert tone="info">{info}</AdminAlert>
          </div>
        ) : null}
      </AdminPanel>

      <AdminPanel>
        <AdminPanelTitle
          kicker="Library"
          title="Categories"
          text={`${items.length} categories available when writing stories.`}
        />
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div>
                <p className="font-extrabold text-navy">{item.name}</p>
                <p className="text-sm text-slate">
                  {item.description || item.slug}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => {
                    setEditingId(item.id);
                    setName(item.name);
                    setDescription(item.description || "");
                    setInfo(null);
                    setError(null);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={dangerBtnClass}
                  disabled={deleting}
                  onClick={() => {
                    setError(null);
                    setDeleteTarget(item);
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
          {items.length === 0 ? (
            <li className="py-6 text-sm text-slate">
              No categories yet. Add Campus, Academics, or Events above.
            </li>
          ) : null}
        </ul>
      </AdminPanel>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Confirm Deletion"
        itemName={deleteTarget?.name}
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        busy={deleting}
        onCancel={() => { if (!deleting) setDeleteTarget(null); }}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleting(true);
          setError(null);
          startTransition(async () => {
            try {
              const res = await adminFetch(`/api/cms/categories/${target.id}`, { method: "DELETE" });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                setError((data as { error?: string }).error || "Could not delete this category. Please try again.");
                return;
              }
              if (editingId === target.id) resetForm();
              setDeleteTarget(null);
              setInfo("Deleted successfully.");
              await load();
            } catch {
              setError("Could not delete this category. Please try again.");
            } finally {
              setDeleting(false);
            }
          });
        }}
      />
    </div>
  );
}
