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
                  onClick={() => {
                    if (
                      !confirm(
                        `Delete “${item.name}”? Stories keep their text tag but lose the link.`,
                      )
                    ) {
                      return;
                    }
                    startTransition(async () => {
                      const res = await adminFetch(
                        `/api/cms/categories/${item.id}`,
                        { method: "DELETE" },
                      );
                      if (!res.ok) {
                        const data = await res.json();
                        setError(data.error || "Could not delete");
                        return;
                      }
                      if (editingId === item.id) resetForm();
                      setInfo("Category deleted.");
                      await load();
                    });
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
    </div>
  );
}
