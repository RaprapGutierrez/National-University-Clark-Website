"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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

type StoryBody = {
  tag?: string;
  date?: string;
  dateRaw?: string;
  venue?: string;
  start?: string;
  end?: string;
  paragraphs?: string[];
  images?: { src: string; alt: string }[];
  gallery?: { src: string; alt: string }[];
  links?: { label: string; href: string }[];
  video?: string;
  blocks?: unknown[];
};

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
    text: "Update text on an existing campus page.",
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
  { id: "published", label: "Live / scheduled" },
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

function statusLabel(status: string, publishedAt?: string | null) {
  if (status === "published") {
    if (publishedAt && new Date(publishedAt).getTime() > Date.now()) {
      return "Scheduled";
    }
    return "Live";
  }
  if (status === "archived") return "Archived";
  return "Not published";
}

function statusClass(status: string, publishedAt?: string | null) {
  if (
    status === "published" &&
    publishedAt &&
    new Date(publishedAt).getTime() > Date.now()
  ) {
    return "rounded-full bg-royal/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-royal";
  }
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
  return `${value}:00+08:00`;
}

function isoToLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const manila = new Date(d.getTime() + 8 * 60 * 60 * 1000);
  const y = manila.getUTCFullYear();
  const m = String(manila.getUTCMonth() + 1).padStart(2, "0");
  const day = String(manila.getUTCDate()).padStart(2, "0");
  const h = String(manila.getUTCHours()).padStart(2, "0");
  const min = String(manila.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${h}:${min}`;
}

function asBody(value: unknown): StoryBody {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as StoryBody;
  }
  return {};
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
  const [showExtras, setShowExtras] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingBlocks, setExistingBlocks] = useState<unknown[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formTopRef = useRef<HTMLDivElement>(null);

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
  const [galleryUrls, setGalleryUrls] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [linkHref, setLinkHref] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [scheduleLocal, setScheduleLocal] = useState("");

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
    const res = await adminFetch(`/api/cms?${params.toString()}`);
    const data = (await res.json()) as ListResponse & { error?: string };
    if (!res.ok) throw new Error(data.error || "Could not load stories");
    if (filterKind === "news") {
      const posts = await adminFetch(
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
      const pages = await adminFetch(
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
    const res = await adminFetch("/api/media?limit=12");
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
    setEditingId(null);
    setExistingBlocks(null);
    setTitle("");
    setSlug("");
    setCategory("Campus");
    setDisplayDate("");
    setVenue("");
    setStartLocal("");
    setEndLocal("");
    setParagraphs("");
    setImageUrl("");
    setGalleryUrls("");
    setLinkLabel("");
    setLinkHref("");
    setVideoUrl("");
    setScheduleLocal("");
    setShowExtras(false);
    setShowPreview(false);
  }

  function loadIntoForm(item: CmsEntry) {
    const body = asBody(item.body);
    const nextKind = kindFromType(item.type);
    setEditingId(item.id);
    setKind(nextKind);
    setTitle(item.title);
    setSlug(item.slug);
    if (nextKind === "page") {
      const meta =
        item.metadata && typeof item.metadata === "object"
          ? (item.metadata as Record<string, unknown>)
          : {};
      const key =
        typeof meta.contentKey === "string"
          ? meta.contentKey
          : item.slug.includes("/")
            ? item.slug
            : pageChoices[0]?.key ?? "";
      setPageKey(key);
      setExistingBlocks(Array.isArray(body.blocks) ? body.blocks : null);
      const textBlock = Array.isArray(body.blocks)
        ? body.blocks.find(
            (b) =>
              b &&
              typeof b === "object" &&
              (b as { type?: string }).type === "text",
          )
        : null;
      const textBody =
        textBlock && typeof textBlock === "object"
          ? (textBlock as { body?: string[]; heading?: string })
          : null;
      setParagraphs((textBody?.body ?? []).join("\n\n"));
      if (textBody?.heading) setTitle(textBody.heading || item.title);
    } else {
      setExistingBlocks(null);
      setCategory(body.tag || "Campus");
      setDisplayDate(body.dateRaw || "");
      setVenue(body.venue || "");
      setStartLocal(isoToLocalInput(body.start));
      setEndLocal(isoToLocalInput(body.end));
      setParagraphs((body.paragraphs ?? []).join("\n\n"));
      setImageUrl(body.images?.[0]?.src || "");
      setGalleryUrls(
        (body.gallery ?? []).map((g) => g.src).filter(Boolean).join("\n"),
      );
      setLinkLabel(body.links?.[0]?.label || "");
      setLinkHref(body.links?.[0]?.href || "");
      setVideoUrl(body.video || "");
    }
    if (
      item.status === "published" &&
      item.published_at &&
      new Date(item.published_at).getTime() > Date.now()
    ) {
      setScheduleLocal(isoToLocalInput(item.published_at));
    } else {
      setScheduleLocal("");
    }
    setInfo(`Editing “${item.title}”. Save when you are done.`);
    setError(null);
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function buildBody(lines: string[]) {
    if (kind === "page") {
      const textBlock = {
        type: "text" as const,
        heading: title.trim() || "Update",
        body: lines.length ? lines : ["Details coming soon."],
      };
      const imageBlock = imageUrl.trim()
        ? {
            type: "image" as const,
            src: imageUrl.trim(),
            alt: title.trim() || "Campus photo",
          }
        : null;
      const otherBlocks = (existingBlocks ?? []).filter((b) => {
        if (!b || typeof b !== "object") return true;
        const t = (b as { type?: string }).type;
        return t !== "text" && t !== "image";
      });
      return {
        blocks: [
          textBlock,
          ...(imageBlock ? [imageBlock] : []),
          ...otherBlocks,
        ],
      };
    }

    const gallery = galleryUrls
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((src) => ({ src, alt: title }));
    const links =
      linkHref.trim() &&
      (linkHref.startsWith("https://") || linkHref.startsWith("/"))
        ? [{ label: linkLabel.trim() || "Learn more", href: linkHref.trim() }]
        : undefined;

    return {
      tag: category,
      date: formatDisplayDate(displayDate) || undefined,
      dateRaw: displayDate || undefined,
      venue: kind === "event" ? venue || undefined : undefined,
      start: kind === "event" ? toIsoFromLocal(startLocal) : undefined,
      end: kind === "event" ? toIsoFromLocal(endLocal) : undefined,
      paragraphs: lines,
      images: imageUrl.trim()
        ? [{ src: imageUrl.trim(), alt: title }]
        : undefined,
      gallery: gallery.length ? gallery : undefined,
      links,
      video: videoUrl.trim() || undefined,
    };
  }

  function saveEntry(mode: "draft" | "publish" | "schedule") {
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
      if (mode === "schedule" && !scheduleLocal) {
        setError("Choose a date and time to publish.");
        return;
      }

      const lines = paragraphs
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);

      const entryType = kind === "page" ? "block_page" : kind;
      const entrySlug = kind === "page" ? pageKey : slug || title;
      const body = buildBody(lines);
      const metadata = kind === "page" ? { contentKey: pageKey } : {};

      const publishAt =
        mode === "schedule"
          ? toIsoFromLocal(scheduleLocal)
          : mode === "publish"
            ? new Date().toISOString()
            : null;

      const payload = {
        title,
        type: entryType,
        slug: entrySlug,
        status: mode === "draft" ? "draft" : "published",
        excerpt: lines[0] || null,
        body,
        metadata,
        published_at: publishAt,
      };

      const res = await adminFetch(
        editingId ? `/api/cms/${editingId}` : "/api/cms",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save. Please try again.");
        return;
      }

      resetForm();
      if (mode === "schedule") {
        setInfo("Scheduled. It will appear on the website at the chosen time.");
      } else if (mode === "publish") {
        setInfo("Saved and published. You can view it on the website.");
      } else {
        setInfo("Saved as a draft. It is not on the website yet.");
      }
      await load();
    });
  }

  function uploadInline(file: File) {
    startTransition(async () => {
      setError(null);
      const body = new FormData();
      body.set("file", file);
      body.set("folder", "uploads");
      body.set("alt", title.trim() || file.name);
      const res = await adminFetch("/api/media", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed. Try a JPG or PNG under 20MB.");
        return;
      }
      setImageUrl(data.item.url);
      setInfo("Photo uploaded and attached to this story.");
      await loadMediaPicks();
    });
  }

  const previewLines = paragraphs
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8">
      <div ref={formTopRef}>
        <AdminPanel className="admin-fade">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <AdminPanelTitle
              kicker={editingId ? "Edit" : "Create"}
              title={editingId ? "Edit this story" : "Add something new"}
              text={
                editingId
                  ? "Update the fields below, then save a draft or publish."
                  : "Pick a type, write in plain language, then save as a draft or publish."
              }
            />
            {editingId ? (
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => {
                  resetForm();
                  setInfo("Started a new story.");
                }}
              >
                New story
              </button>
            ) : null}
          </div>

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
                  disabled={Boolean(editingId)}
                  onClick={() => setKind(option.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-navy bg-navy text-white shadow-md"
                      : "border-line bg-white hover:border-navy/30"
                  } disabled:opacity-70`}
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
              <>
                <label className={`${labelClass} sm:col-span-2`}>
                  Which page are you updating?
                  <select
                    value={pageKey}
                    onChange={(e) => setPageKey(e.target.value)}
                    className={fieldClass}
                    disabled={Boolean(editingId)}
                  >
                    {pageChoices.map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Page text
                  <textarea
                    value={paragraphs}
                    onChange={(e) => setParagraphs(e.target.value)}
                    rows={6}
                    className={fieldClass}
                    placeholder={
                      "Write the page content.\n\nOne idea per line or paragraph."
                    }
                  />
                </label>
                <p className="sm:col-span-2 text-sm text-slate">
                  This replaces the main text block on that page when published.
                  Extra layout blocks added by a developer are kept.
                </p>
              </>
            ) : (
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
            )}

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
            ) : null}

            <div className="sm:col-span-2">
              <p className={labelClass}>Photo (optional)</p>
              <p className="mt-1 text-sm text-slate">
                Upload here, or pick a recent photo.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="block w-full max-w-md text-sm font-semibold text-navy file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:text-xs file:font-extrabold file:uppercase file:tracking-wider file:text-white"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadInline(file);
                  }}
                />
                <button
                  type="button"
                  className={secondaryBtnClass}
                  disabled={pending}
                  onClick={() => fileRef.current?.click()}
                >
                  Upload photo
                </button>
              </div>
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
              ) : null}
              {imageUrl ? (
                <div className="relative mt-3 h-40 w-full max-w-sm overflow-hidden rounded-2xl bg-mist">
                  <Image
                    src={imageUrl}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : null}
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
            </div>

            <div className="sm:col-span-2">
              <button
                type="button"
                className="text-sm font-bold text-royal underline"
                onClick={() => setShowExtras((v) => !v)}
              >
                {showExtras
                  ? "Hide extra options"
                  : "More options (gallery, link, video, schedule)"}
              </button>
              {showExtras ? (
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  {kind !== "page" ? (
                    <>
                      <label className={`${labelClass} sm:col-span-2`}>
                        Extra photo links (one per line)
                        <textarea
                          value={galleryUrls}
                          onChange={(e) => setGalleryUrls(e.target.value)}
                          rows={3}
                          className={fieldClass}
                          placeholder="https://..."
                        />
                      </label>
                      <label className={labelClass}>
                        Button label
                        <input
                          value={linkLabel}
                          onChange={(e) => setLinkLabel(e.target.value)}
                          className={fieldClass}
                          placeholder="Learn more"
                        />
                      </label>
                      <label className={labelClass}>
                        Button link
                        <input
                          value={linkHref}
                          onChange={(e) => setLinkHref(e.target.value)}
                          className={fieldClass}
                          placeholder="https://..."
                        />
                      </label>
                      <label className={`${labelClass} sm:col-span-2`}>
                        Video link (optional)
                        <input
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          className={fieldClass}
                          placeholder="https://..."
                        />
                      </label>
                    </>
                  ) : null}
                  <label className={`${labelClass} sm:col-span-2`}>
                    Schedule publish (optional)
                    <input
                      type="datetime-local"
                      value={scheduleLocal}
                      onChange={(e) => setScheduleLocal(e.target.value)}
                      className={fieldClass}
                    />
                    <span className="mt-1 block text-xs font-semibold normal-case tracking-normal text-slate">
                      Leave blank to publish immediately. Times use Philippine
                      time (UTC+8).
                    </span>
                  </label>
                  {kind !== "page" ? (
                    <>
                      <button
                        type="button"
                        className="text-sm font-bold text-royal underline sm:col-span-2"
                        onClick={() => setShowSlugEdit((v) => !v)}
                      >
                        {showSlugEdit
                          ? "Hide web address"
                          : "Edit web address (optional)"}
                      </button>
                      {showSlugEdit ? (
                        <label className={`${labelClass} sm:col-span-2`}>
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
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending}
              className={secondaryBtnClass}
              onClick={() => saveEntry("draft")}
            >
              {pending ? "Saving" : editingId ? "Save draft" : "Save as draft"}
            </button>
            <button
              type="button"
              disabled={pending}
              className={secondaryBtnClass}
              onClick={() => setShowPreview(true)}
            >
              Preview
            </button>
            {scheduleLocal ? (
              <button
                type="button"
                disabled={pending}
                className={primaryBtnClass}
                onClick={() => saveEntry("schedule")}
              >
                {pending ? "Scheduling" : "Schedule publish"}
              </button>
            ) : (
              <button
                type="button"
                disabled={pending}
                className={primaryBtnClass}
                onClick={() => saveEntry("publish")}
              >
                {pending
                  ? "Publishing"
                  : editingId
                    ? "Save & publish"
                    : "Publish to website"}
              </button>
            )}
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
      </div>

      {showPreview ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-royal">
                  Preview
                </p>
                <h3 className="mt-1 text-2xl font-extrabold text-navy">
                  {title || "Untitled"}
                </h3>
              </div>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => setShowPreview(false)}
              >
                Close
              </button>
            </div>
            <p className="mt-2 text-sm text-slate">
              {kind === "page"
                ? `Page · ${pageKey}`
                : `${category || "Campus"}${displayDate ? ` · ${formatDisplayDate(displayDate)}` : ""}`}
            </p>
            {imageUrl ? (
              <div className="relative mt-4 aspect-[16/9] overflow-hidden rounded-2xl bg-mist">
                <Image
                  src={imageUrl}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-navy">
              {previewLines.length ? (
                previewLines.map((line) => <p key={line}>{line}</p>)
              ) : (
                <p className="text-slate">No story text yet.</p>
              )}
            </div>
            {venue ? (
              <p className="mt-4 text-sm font-semibold text-royal">
                Venue: {venue}
              </p>
            ) : null}
            {linkHref ? (
              <p className="mt-2 text-sm text-slate">
                Button: {linkLabel || "Learn more"} → {linkHref}
              </p>
            ) : null}
            <p className="mt-6 text-xs text-slate">
              This is a desk preview. The live page may use campus layout around
              your content.
            </p>
          </div>
        </div>
      ) : null}

      <AdminPanel className="admin-fade-delay">
        <AdminPanelTitle
          kicker="Your content"
          title={count === 1 ? "1 story" : `${count} stories`}
          text="Edit drafts, schedule, publish, or open live pages."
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
                        <span
                          className={statusClass(
                            item.status,
                            item.published_at,
                          )}
                        >
                          {statusLabel(item.status, item.published_at)}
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
                    <button
                      type="button"
                      className={secondaryBtnClass}
                      onClick={() => loadIntoForm(item)}
                    >
                      Edit
                    </button>
                    {item.status !== "published" ||
                    (item.published_at &&
                      new Date(item.published_at).getTime() > Date.now()) ? (
                      <button
                        type="button"
                        className={primaryBtnClass}
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            setError(null);
                            const res = await adminFetch(`/api/cms/${item.id}`, {
                              method: "PATCH",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({
                                status: "published",
                                published_at: new Date().toISOString(),
                              }),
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
                        Publish now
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
                              const res = await adminFetch(`/api/cms/${item.id}`, {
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
                              setInfo(
                                "Removed from the website. Saved as a draft.",
                              );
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
                          const res = await adminFetch(`/api/cms/${item.id}`, {
                            method: "DELETE",
                          });
                          if (!res.ok) {
                            const data = await res.json();
                            setError(data.error || "Could not delete");
                            return;
                          }
                          if (editingId === item.id) resetForm();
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
