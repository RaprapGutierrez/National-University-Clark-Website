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

type Kind = "event" | "news" | "research";
type Photo = { src: string; alt: string };
type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};

type Form = {
  title: string;
  tag: string;
  date: string;
  venue: string;
  text: string;
  photos: Photo[];
  links: string;
  video: string;
};

type LoadedPost = {
  title: string;
  tag: string;
  date?: string;
  venue?: string;
  body: string[];
  images?: Photo[];
  links?: { label: string; href: string }[];
  video?: string;
};

function toForm(p: LoadedPost): Form {
  return {
    title: p.title ?? "",
    tag: p.tag ?? "",
    date: p.date ?? "",
    venue: p.venue ?? "",
    text: (p.body ?? []).join("\n"),
    photos: (p.images ?? []).map((i) => ({ src: i.src, alt: i.alt })),
    links: (p.links ?? []).map((l) => `${l.label} | ${l.href}`).join("\n"),
    video: p.video ?? "",
  };
}

function parseLinks(value: string) {
  return value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf("|");
      if (i < 0) return { label: line, href: line };
      return { label: line.slice(0, i).trim(), href: line.slice(i + 1).trim() };
    });
}

export function PostEditModal({
  kind,
  slug,
  media,
  onClose,
  onSaved,
}: {
  kind: Kind;
  slug: string;
  media: MediaPick[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // which photo the media library is choosing for: a row number, or "add"
  const [picking, setPicking] = useState<number | "add" | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    adminFetch(`/api/admin/posts?kind=${kind}&slug=${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load this post.");
        if (!cancelled) setForm(toForm(json.post as LoadedPost));
      })
      .catch((e) => {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Could not load this post.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, slug]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  function patch<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  function setPhoto(index: number, change: Partial<Photo>) {
    setForm((f) =>
      f
        ? {
            ...f,
            photos: f.photos.map((p, i) =>
              i === index ? { ...p, ...change } : p,
            ),
          }
        : f,
    );
  }

  function movePhoto(index: number, dir: -1 | 1) {
    setForm((f) => {
      if (!f) return f;
      const to = index + dir;
      if (to < 0 || to >= f.photos.length) return f;
      const photos = [...f.photos];
      [photos[index], photos[to]] = [photos[to], photos[index]];
      return { ...f, photos };
    });
  }

  function pickMedia(m: MediaPick) {
    if (picking === "add") {
      setForm((f) =>
        f
          ? { ...f, photos: [...f.photos, { src: m.url, alt: m.filename }] }
          : f,
      );
    } else if (typeof picking === "number") {
      setPhoto(picking, { src: m.url });
    }
    setPicking(null);
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/posts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          slug,
          post: {
            title: form.title,
            tag: form.tag,
            date: form.date,
            venue: form.venue,
            body: form.text
              .split(/\n+/)
              .map((p) => p.trim())
              .filter(Boolean),
            images: form.photos,
            links: parseLinks(form.links),
            video: form.video,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Could not save. Please try again.");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-navy/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit this post"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="border-b border-line px-6 py-4">
          <p className="text-lg font-extrabold text-navy">
            {form?.title ? `Edit: ${form.title}` : "Edit this post"}
          </p>
          <p className="mt-0.5 text-sm text-slate">
            Change the words and photos of this post in one place, then save
            once.
          </p>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {error ? <AdminAlert>{error}</AdminAlert> : null}
          {loading ? <p className="text-sm text-slate">Loading…</p> : null}

          {form ? (
            <>
              <label className={labelClass}>
                Title
                <input
                  className={`${fieldClass} mt-1`}
                  type="text"
                  value={form.title}
                  maxLength={300}
                  onChange={(e) => patch("title", e.target.value)}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Small label
                  <input
                    className={`${fieldClass} mt-1`}
                    type="text"
                    value={form.tag}
                    maxLength={60}
                    placeholder="For example: Award, Partnership, Upcoming"
                    onChange={(e) => patch("tag", e.target.value)}
                  />
                </label>
                <label className={labelClass}>
                  Date shown
                  <input
                    className={`${fieldClass} mt-1`}
                    type="text"
                    value={form.date}
                    maxLength={60}
                    placeholder="For example: November 20, 2026"
                    onChange={(e) => patch("date", e.target.value)}
                  />
                </label>
              </div>

              <label className={labelClass}>
                Place (optional)
                <input
                  className={`${fieldClass} mt-1`}
                  type="text"
                  value={form.venue}
                  maxLength={200}
                  onChange={(e) => patch("venue", e.target.value)}
                />
              </label>

              <label className={labelClass}>
                The story
                <textarea
                  className={`${fieldClass} mt-1 min-h-48`}
                  value={form.text}
                  onChange={(e) => patch("text", e.target.value)}
                />
                <span className="mt-1 block text-xs font-normal text-slate">
                  One paragraph per line.
                </span>
              </label>

              <div>
                <p className={labelClass}>Photos</p>
                <p className="mt-1 text-xs text-slate">
                  The first photos are the ones shown on the card. Use the
                  arrows to change the order.
                </p>
                <div className="mt-2 space-y-3">
                  {form.photos.length === 0 ? (
                    <p className="text-sm text-slate">No photos yet.</p>
                  ) : null}
                  {form.photos.map((p, index) => (
                    <div
                      key={index}
                      className="flex gap-3 rounded-2xl border border-line bg-mist/50 p-3"
                    >
                      {p.src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.src}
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
                          value={p.src}
                          placeholder="/events/photo.jpg or https://…"
                          onChange={(e) =>
                            setPhoto(index, { src: e.target.value })
                          }
                        />
                        <input
                          className={fieldClass}
                          type="text"
                          value={p.alt}
                          placeholder="Short description of the photo"
                          onChange={(e) =>
                            setPhoto(index, { alt: e.target.value })
                          }
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={secondaryBtnClass}
                            onClick={() => setPicking(index)}
                          >
                            Choose from the media library
                          </button>
                          <button
                            type="button"
                            className={secondaryBtnClass}
                            aria-label="Move up"
                            disabled={index === 0}
                            onClick={() => movePhoto(index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className={secondaryBtnClass}
                            aria-label="Move down"
                            disabled={index === form.photos.length - 1}
                            onClick={() => movePhoto(index, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className={dangerBtnClass}
                            onClick={() =>
                              setForm((f) =>
                                f
                                  ? {
                                      ...f,
                                      photos: f.photos.filter(
                                        (_, i) => i !== index,
                                      ),
                                    }
                                  : f,
                              )
                            }
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={secondaryBtnClass}
                    onClick={() => setPicking("add")}
                  >
                    + Add photo from the media library
                  </button>
                  <button
                    type="button"
                    className={secondaryBtnClass}
                    onClick={() =>
                      setForm((f) =>
                        f
                          ? {
                              ...f,
                              photos: [...f.photos, { src: "", alt: "" }],
                            }
                          : f,
                      )
                    }
                  >
                    + Add photo by address
                  </button>
                </div>

                {picking !== null ? (
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {media.length === 0 ? (
                      <p className="col-span-full text-sm text-slate">
                        No photos in the media library yet. Upload some in
                        Photos first.
                      </p>
                    ) : (
                      media.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => pickMedia(m)}
                          className="overflow-hidden rounded-lg border-2 border-line bg-white hover:border-gold"
                          title={m.filename}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={m.url}
                            alt={m.filename}
                            className="h-16 w-full object-cover"
                          />
                        </button>
                      ))
                    )}
                    <button
                      type="button"
                      className={`${secondaryBtnClass} col-span-full`}
                      onClick={() => setPicking(null)}
                    >
                      Close library
                    </button>
                  </div>
                ) : null}
              </div>

              <label className={labelClass}>
                Buttons and links (optional)
                <textarea
                  className={`${fieldClass} mt-1 min-h-24`}
                  value={form.links}
                  placeholder="Register here | https://…"
                  onChange={(e) => patch("links", e.target.value)}
                />
                <span className="mt-1 block text-xs font-normal text-slate">
                  One per line, like: Button text | https://address
                </span>
              </label>

              <label className={labelClass}>
                Facebook video link (optional)
                <input
                  className={`${fieldClass} mt-1`}
                  type="text"
                  value={form.video}
                  placeholder="https://…"
                  onChange={(e) => patch("video", e.target.value)}
                />
              </label>
            </>
          ) : null}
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
            disabled={saving || loading || !form || !form.title.trim()}
          >
            {saving ? "Saving…" : "Save post"}
          </button>
        </div>
      </div>
    </div>
  );
}
