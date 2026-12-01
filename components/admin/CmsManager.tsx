"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { publicPathForEntry } from "@/lib/cms/paths";
import type { CmsEntry, CmsStatus } from "@/lib/cms/types";
import { sections } from "@/lib/site";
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

type ListResponse = { items: CmsEntry[]; count: number };

type MediaPick = {
  id: string;
  url: string;
  filename: string;
  mime_type: string | null;
};

type FriendlyKind = "news" | "event" | "page";

const KIND_OPTIONS: Array<{
  id: FriendlyKind;
  title: string;
  text: string;
  where: string;
}> = [
  {
    id: "news",
    title: "News story",
    text: "Announcements, awards, and campus updates.",
    where: "News page",
  },
  {
    id: "event",
    title: "Campus event",
    text: "Workshops, assemblies, and celebrations.",
    where: "Events page",
  },
  {
    id: "page",
    title: "Website page",
    text: "Update an existing campus page.",
    where: "Chosen page",
  },
];

const FILTERS: Array<{ id: "all" | FriendlyKind; label: string }> = [
  { id: "all", label: "Everything" },
  { id: "news", label: "News" },
  { id: "event", label: "Events" },
  { id: "page", label: "Pages" },
];

const STATUS_FILTERS: Array<{ id: CmsStatus | "all"; label: string }> = [
  { id: "all", label: "Any status" },
  { id: "draft", label: "Not published" },
  { id: "published", label: "Live" },
  { id: "archived", label: "Archived" },
];

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function statusLabel(status: string) {
  if (status === "published") return "Live";
  if (status === "archived") return "Archived";
  return "Not published";
}

function statusClass(status: string) {
  if (status === "published") {
    return "rounded-full bg-navy px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-gold";
  }
  if (status === "archived") {
    return "rounded-full bg-mist px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate";
  }
  return "rounded-full bg-gold/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-navy";
}

function kindFromType(type: string): FriendlyKind {
  if (type === "event") return "event";
  if (type === "page" || type === "block_page") return "page";
  return "news";
}

function formatDisplayDate(isoDate: string) {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-PH", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function toIsoFromLocal(value: string) {
  if (!value) return undefined;
  // datetime-local -> treat as Asia/Manila (+08:00)
  return `${value}:00+08:00`;
}

const pageChoices = sections.flatMap((section) =>
  section.pages.map((page) => ({
    key: `${section.slug}/${page.slug}`,
    label: `${section.title} · ${page.title}`,
  })),
);

export function CmsManager() {
  const [items, setItems] = useState<CmsEntry[]>([]);
  const [count, setCount] = useState(0);
  const [filterKind, setFilterKind] = useState<"all" | FriendlyKind>("all");
  const [status, setStatus] = useState<CmsStatus | "all">("all");
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [mediaPicks, setMediaPicks] = useState<MediaPick[]>([]);
  const [showPhotoLink, setShowPhotoLink] = useState(false);
  const [showSlugEdit, setShowSlugEdit] = useState(false);

  const [kind, setKind] = useState<FriendlyKind>("news");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [pageKey, setPageKey] = useState(pageChoices[0]?.key ?? "");
  const [category, setCategory] = useState("Campus");
  const [displayDate, setDisplayDate] = useState("");
  const [venue, setVenue] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [endLocal, setEndLocal] = useState("");
  const [paragraphs, setParagraphs] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const autoSlug = useMemo(
    () => slugify(kind === "page" ? pageKey : slug || title),
    [kind, pageKey, slug, title],
  );

  const previewPath = publicPathForEntry(
    kind === "page" ? "block_page" : kind,
    kind === "page" ? pageKey : autoSlug || "title",
    kind === "page" ? { contentKey: pageKey } : undefined,
  );

  async function load() {
    const params = new URLSearchParams();
    if (filterKind === "news") params.set("type", "news");
    if (filterKind === "event") params.set("type", "event");
    if (filterKind === "page") params.set("type", "block_page");
    if (status !== "all") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/cms?${params.toString()}`);
    const data = (await res.json()) as ListResponse & { error?: string };
    if (!res.ok) throw new Error(data.error || "Could not load stories");
    // Include posts when filtering news
    if (filterKind === "news") {
      const posts = await fetch(
        `/api/cms?type=post${status !== "all" ? `&status=${status}` : ""}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`,
      );
      if (posts.ok) {
        const postData = (await posts.json()) as ListResponse;
        const merged = [...data.items, ...postData.items];
        const byId = new Map(merged.map((i) => [i.id, i]));
        setItems([...byId.values()]);
        setCount(byId.size);
        return;
      }
    }
    if (filterKind === "page") {
      const pages = await fetch(
        `/api/cms?type=page${status !== "all" ? `&status=${status}` : ""}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`,
      );
      if (pages.ok) {
        const pageData = (await pages.json()) as ListResponse;
        const merged = [...data.items, ...pageData.items];
        const byId = new Map(merged.map((i) => [i.id, i]));
        setItems([...byId.values()]);
        setCount(byId.size);
        return;
      }
    }
    setItems(data.items);
    setCount(data.count);
  }

  async function loadMediaPicks() {
    const res = await fetch("/api/media?limit=12");
    if (!res.ok) return;
    const data = await res.json();
    setMediaPicks(
      (data.items as MediaPick[]).filter((m) =>
        m.mime_type?.startsWith("image/"),
      ),
    );
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
      loadMediaPicks().catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKind, status]);

  function resetForm() {
    setTitle("");
    setSlug("");
    setCategory("Campus");
    setDisplayDate("");
    setVenue("");
    setStartLocal("");
    setEndLocal("");
    setParagraphs("");
    setImageUrl("");
  }

  function createEntry(publishNow: boolean) {
    startTransition(async () => {
      setError(null);
      setInfo(null);

      if (!title.trim()) {
        setError("Please add a title.");
        return;
      }
      if (kind === "page" && !pageKey) {
        setError("Please choose which website page to update.");
        return;
      }

      const lines = paragraphs
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);

      const entryType = kind === "page" ? "block_page" : kind;
      const entrySlug = kind === "page" ? pageKey : slug || title;
      const body =
        kind === "page"
          ? { blocks: [] }
          : {
              tag: category,
              date: formatDisplayDate(displayDate) || undefined,
              venue: kind === "event" ? venue || undefined : undefined,
              start: kind === "event" ? toIsoFromLocal(startLocal) : undefined,
              end: kind === "event" ? toIsoFromLocal(endLocal) : undefined,
              paragraphs: lines,
              images: imageUrl.trim()
                ? [{ src: imageUrl.trim(), alt: title }]
                : undefined,
            };
      const metadata =
        kind === "page" ? { contentKey: pageKey } : {};

      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type: entryType,
          slug: entrySlug,
          status: publishNow ? "published" : "draft",
          excerpt: lines[0] || null,
          body,
          metadata,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save. Please try again.");
        return;
      }

      resetForm();
      setInfo(
        publishNow
          ? `Saved and published. You can view it on the website.`
          : "Saved as a draft. It is not on the website yet.",
      );
      await load();
    });
  }

  return (
    <div className="space-y-8">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Create"
          title="Add something new"
          text="Pick a type, write in plain language, then save as a draft or publish to the website."
        />

        <ol className="mb-6 grid gap-2 sm:grid-cols-3">
          {[
            "1. Choose a type",
            "2. Write your content",
            "3. Save or publish",
          ].map((step) => (
            <li
              key={step}
              className="rounded-2xl bg-mist px-4 py-3 text-sm font-bold text-navy"
            >
              {step}
            </li>
          ))}
        </ol>

        <div className="grid gap-3 sm:grid-cols-3">
          {KIND_OPTIONS.map((option) => {
            const active = kind === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setKind(option.id)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-navy bg-navy text-white shadow-md"
                    : "border-line bg-white hover:border-navy/30"
                }`}
              >
                <p className="font-extrabold">{option.title}</p>
                <p
                  className={`mt-1 text-sm ${active ? "text-white/75" : "text-slate"}`}
                >
                  {option.text}
                </p>
                <p
                  className={`mt-3 text-xs font-bold uppercase tracking-wider ${
                    active ? "text-gold" : "text-royal"
                  }`}
                >
                  Goes to {option.where}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl bg-mist/70 px-4 py-3 text-sm text-slate">
          After publishing, people will see this on{" "}
          <span className="font-bold text-navy">{previewPath}</span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className={`${labelClass} sm:col-span-2`}>
            Title
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
              placeholder={
                kind === "event"
                  ? "Example: Christmas celebration on campus"
                  : "Example: NU Clark wins recognition"
              }
            />
          </label>

          {kind === "page" ? (
            <label className={`${labelClass} sm:col-span-2`}>
              Which page are you updating?
              <select
                value={pageKey}
                onChange={(e) => setPageKey(e.target.value)}
                className={fieldClass}
              >
                {pageChoices.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {kind !== "page" ? (
            <>
              <label className={labelClass}>
                Category
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={fieldClass}
                  placeholder="Campus, Recognition, Upcoming"
                />
              </label>
              <label className={labelClass}>
                Date to show
                <input
                  type="date"
                  value={displayDate}
                  onChange={(e) => setDisplayDate(e.target.value)}
                  className={fieldClass}
                />
              </label>
            </>
          ) : null}

          {kind === "event" ? (
            <>
              <label className={`${labelClass} sm:col-span-2`}>
                Where is it?
                <input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className={fieldClass}
                  placeholder="Main Lobby, Gym, Online"
                />
              </label>
              <label className={labelClass}>
                Starts
                <input
                  type="datetime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className={labelClass}>
                Ends
                <input
                  type="datetime-local"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className={fieldClass}
                />
              </label>
            </>
          ) : null}

          {kind !== "page" ? (
            <label className={`${labelClass} sm:col-span-2`}>
              Story text
              <textarea
                value={paragraphs}
                onChange={(e) => setParagraphs(e.target.value)}
                rows={6}
                className={fieldClass}
                placeholder={
                  "Write one idea per line.\n\nExample:\nStudents gathered for the opening program.\nFaculty and guests joined the celebration."
                }
              />
            </label>
          ) : (
            <p className="sm:col-span-2 rounded-2xl bg-mist px-4 py-3 text-sm text-slate">
              Page updates save a draft for that campus page. Add details in the
              title and publish when ready. For full page layouts, ask a
              developer to help with content blocks.
            </p>
          )}

          <div className="sm:col-span-2">
            <p className={labelClass}>Photo (optional)</p>
            <p className="mt-1 text-sm text-slate">
              Choose a recent upload, or paste a photo link.
            </p>
            {mediaPicks.length > 0 ? (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {mediaPicks.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setImageUrl(m.url)}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      imageUrl === m.url
                        ? "border-gold"
                        : "border-transparent hover:border-navy/20"
                    }`}
                    title={m.filename}
                  >
                    <Image
                      src={m.url}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate">
                No photos uploaded yet.{" "}
                <Link href="/admin/media" className="font-bold text-royal underline">
                  Upload a photo
                </Link>{" "}
                first, then come back.
              </p>
            )}
            <button
              type="button"
              className="mt-3 text-sm font-bold text-royal underline"
              onClick={() => setShowPhotoLink((v) => !v)}
            >
              {showPhotoLink ? "Hide photo link" : "Paste a photo link instead"}
            </button>
            {showPhotoLink ? (
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className={fieldClass}
                placeholder="Paste the photo link you copied"
              />
            ) : null}
            {kind !== "page" ? (
              <>
                <button
                  type="button"
                  className="mt-3 block text-sm font-bold text-royal underline"
                  onClick={() => setShowSlugEdit((v) => !v)}
                >
                  {showSlugEdit
                    ? "Hide web address"
                    : "Edit web address (optional)"}
                </button>
                {showSlugEdit ? (
                  <label className={`${labelClass} mt-2`}>
                    Web address ending
                    <input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className={fieldClass}
                      placeholder="Leave blank to create automatically"
                    />
                  </label>
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            className={secondaryBtnClass}
            onClick={() => createEntry(false)}
          >
            {pending ? "Saving" : "Save as draft"}
          </button>
          <button
            type="button"
            disabled={pending}
            className={primaryBtnClass}
            onClick={() => createEntry(true)}
          >
            {pending ? "Publishing" : "Publish to website"}
          </button>
        </div>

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

      <AdminPanel className="admin-fade-delay">
        <AdminPanelTitle
          kicker="Your content"
          title={count === 1 ? "1 story" : `${count} stories`}
          text="Open drafts to publish, or view live pages on the website."
        />

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterKind(f.id)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wider ${
                filterKind === f.id
                  ? "bg-navy text-gold"
                  : "bg-mist text-navy hover:bg-navy/10"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className={labelClass}>
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CmsStatus | "all")}
              className={fieldClass}
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className={`${labelClass} min-w-[12rem] flex-1`}>
            Search
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={fieldClass}
              placeholder="Search by title"
            />
          </label>
          <button
            type="button"
            className={secondaryBtnClass}
            onClick={() =>
              startTransition(() => {
                load().catch((e) => setError(e.message));
              })
            }
          >
            Search
          </button>
        </div>

        {count === 0 ? (
          <div className="mt-6 rounded-2xl bg-mist/70 px-5 py-10 text-center">
            <p className="text-lg font-extrabold text-navy">Nothing here yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate">
              Create a news story or event above. Save a draft first if you are
              still writing, then publish when it is ready.
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {items.map((item) => {
              const href = publicPathForEntry(
                item.type,
                item.slug,
                item.metadata,
              );
              const kindLabel =
                kindFromType(item.type) === "event"
                  ? "Event"
                  : kindFromType(item.type) === "page"
                    ? "Page"
                    : "News";
              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-line bg-white px-4 py-4 shadow-sm sm:px-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-extrabold text-navy">{item.title}</p>
                        <span className={statusClass(item.status)}>
                          {statusLabel(item.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate">
                        {kindLabel}
                        <span className="mx-1.5 text-line">|</span>
                        Appears at{" "}
                        <span className="font-semibold text-royal">{href}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.status !== "published" ? (
                      <button
                        type="button"
                        className={primaryBtnClass}
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            setError(null);
                            const res = await fetch(`/api/cms/${item.id}`, {
                              method: "PATCH",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({ status: "published" }),
                            });
                            if (!res.ok) {
                              const data = await res.json();
                              setError(data.error || "Could not publish");
                              return;
                            }
                            setInfo(`Now live on the website: ${href}`);
                            await load();
                          });
                        }}
                      >
                        Publish
                      </button>
                    ) : (
                      <>
                        <Link
                          href={href}
                          target="_blank"
                          className={secondaryBtnClass}
                        >
                          View on website
                        </Link>
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          disabled={pending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await fetch(`/api/cms/${item.id}`, {
                                method: "PATCH",
                                headers: {
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify({ status: "draft" }),
                              });
                              if (!res.ok) {
                                const data = await res.json();
                                setError(data.error || "Could not unpublish");
                                return;
                              }
                              setInfo("Removed from the website. Saved as a draft.");
                              await load();
                            });
                          }}
                        >
                          Unpublish
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className={dangerBtnClass}
                      onClick={() => {
                        if (
                          !confirm(
                            `Delete "${item.title}"? This cannot be undone.`,
                          )
                        ) {
                          return;
                        }
                        startTransition(async () => {
                          const res = await fetch(`/api/cms/${item.id}`, {
                            method: "DELETE",
                          });
                          if (!res.ok) {
                            const data = await res.json();
                            setError(data.error || "Could not delete");
                            return;
                          }
                          await load();
                        });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </AdminPanel>
    </div>
  );
}
