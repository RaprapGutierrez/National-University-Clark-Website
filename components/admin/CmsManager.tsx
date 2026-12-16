"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { publicPathForEntry } from "@/lib/cms/paths";
import type { CmsEntry, CmsStatus } from "@/lib/cms/types";
import { sections } from "@/lib/site";
import { RevisionsPanel } from "@/components/admin/RevisionsPanel";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  CoachNote,
  GuideSteps,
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
type FriendlyKind = "news" | "event" | "research" | "page";
type CategoryOption = { id: string; name: string; slug: string };
type StoryBody = {
  tag?: string;
  tags?: string[];
  hashtags?: string[];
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

const WIZARD_STEPS = [
  { id: "choose", label: "Choose", hint: "What are you posting?" },
  { id: "write", label: "Write", hint: "Title and story" },
  { id: "photo", label: "Photo", hint: "Optional picture" },
  { id: "publish", label: "Publish", hint: "Review and go live" },
];

const KIND_OPTIONS: Array<{
  id: FriendlyKind;
  title: string;
  text: string;
  where: string;
  image: string;
}> = [
  {
    id: "news",
    title: "News story",
    text: "Share an announcement, award, or campus update.",
    where: "Shows on the News page",
    image: "/about/hero/campus-02.jpg",
  },
  {
    id: "event",
    title: "Campus event",
    text: "Post a workshop, assembly, or celebration.",
    where: "Shows on Events",
    image: "/community/cover.jpg",
  },
  {
    id: "research",
    title: "Research spotlight",
    text: "Share faculty work, publications, or lab updates.",
    where: "Shows on Research",
    image: "/about/hero/campus-02.jpg",
  },
  {
    id: "page",
    title: "Website page",
    text: "Update text on an existing campus page.",
    where: "Updates a chosen page",
    image: "/careers/campus-01.jpg",
  },
];

const FILTERS: Array<{ id: "all" | FriendlyKind; label: string }> = [
  { id: "all", label: "Everything" },
  { id: "news", label: "News" },
  { id: "event", label: "Events" },
  { id: "research", label: "Research" },
  { id: "page", label: "Pages" },
];

const STATUS_FILTERS: Array<{ id: CmsStatus | "all"; label: string }> = [
  { id: "all", label: "Any status" },
  { id: "draft", label: "Drafts" },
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
  return "Draft";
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
  if (type === "research") return "research";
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
  const [showExtras, setShowExtras] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingBlocks, setExistingBlocks] = useState<unknown[] | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const formTopRef = useRef<HTMLDivElement>(null);

  const [kind, setKind] = useState<FriendlyKind>("news");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [pageKey, setPageKey] = useState(pageChoices[0]?.key ?? "");
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoryId, setCategoryId] = useState<string>("");
  const [category, setCategory] = useState("Campus");
  const [tagsText, setTagsText] = useState("");
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [imageAlt, setImageAlt] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [showSeo, setShowSeo] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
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

  const canGoWrite = true;
  const canGoPhoto = title.trim().length > 0;
  const canGoPublish = title.trim().length > 0;

  async function loadCategories() {
    const res = await adminFetch("/api/cms/categories");
    if (!res.ok) return;
    const data = await res.json();
    const list = (data.items as CategoryOption[]) ?? [];
    setCategories(list);
    if (!categoryId && list[0]) {
      setCategoryId(list[0].id);
      setCategory(list[0].name);
    }
  }

  async function load() {
    const params = new URLSearchParams();
    if (filterKind === "news") params.set("type", "news");
    if (filterKind === "event") params.set("type", "event");
    if (filterKind === "research") params.set("type", "research");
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
    const json = await res.json();
    setMediaPicks(
      (json.items as MediaPick[]).filter((m) =>
        m.mime_type?.startsWith("image/"),
      ),
    );
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
      loadMediaPicks().catch(() => undefined);
      loadCategories().catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKind, status]);

  function resetForm() {
    setEditingId(null);
    setExistingBlocks(null);
    setTitle("");
    setSlug("");
    setCategory(categories[0]?.name ?? "Campus");
    setCategoryId(categories[0]?.id ?? "");
    setTagsText("");
    setCoverMediaId(null);
    setImageAlt("");
    setSeoTitle("");
    setSeoDescription("");
    setSeoKeywords("");
    setShowSeo(false);
    setShowHistory(false);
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
    setWizardStep(0);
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
      const tag = body.tag || "Campus";
      setCategory(tag);
      const matched =
        categories.find((c) => c.id === item.category_id) ||
        categories.find((c) => c.name.toLowerCase() === tag.toLowerCase());
      setCategoryId(matched?.id ?? item.category_id ?? categories[0]?.id ?? "");
      if (matched) setCategory(matched.name);
      setCoverMediaId(item.cover_media_id);
      const tagList =
        body.tags?.length
          ? body.tags
          : body.hashtags?.length
            ? body.hashtags
            : [];
      setTagsText(tagList.join(", "));
      setDisplayDate(body.dateRaw || "");
      setVenue(body.venue || "");
      setStartLocal(isoToLocalInput(body.start));
      setEndLocal(isoToLocalInput(body.end));
      setParagraphs((body.paragraphs ?? []).join("\n\n"));
      setImageUrl(body.images?.[0]?.src || "");
      setImageAlt(body.images?.[0]?.alt || item.title);
      setGalleryUrls(
        (body.gallery ?? []).map((g) => g.src).filter(Boolean).join("\n"),
      );
      setLinkLabel(body.links?.[0]?.label || "");
      setLinkHref(body.links?.[0]?.href || "");
      setVideoUrl(body.video || "");
    }
    const meta =
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : {};
    setSeoTitle(typeof meta.seoTitle === "string" ? meta.seoTitle : "");
    setSeoDescription(
      typeof meta.seoDescription === "string" ? meta.seoDescription : "",
    );
    setSeoKeywords(
      typeof meta.seoKeywords === "string" ? meta.seoKeywords : "",
    );
    setShowSeo(Boolean(meta.seoTitle || meta.seoDescription || meta.seoKeywords));
    setShowHistory(false);
    if (
      item.status === "published" &&
      item.published_at &&
      new Date(item.published_at).getTime() > Date.now()
    ) {
      setScheduleLocal(isoToLocalInput(item.published_at));
    } else {
      setScheduleLocal("");
    }
    setInfo(`Editing “${item.title}”. Follow the steps, then save.`);
    setError(null);
    setCelebrate(false);
    setWizardStep(1);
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

    const tags = tagsText
      .split(/[,#]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const imageAltText = imageAlt.trim() || title.trim() || "Campus photo";
    const gallery = galleryUrls
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((src) => ({ src, alt: imageAltText }));
    const links =
      linkHref.trim() &&
      (linkHref.startsWith("https://") || linkHref.startsWith("/"))
        ? [{ label: linkLabel.trim() || "Learn more", href: linkHref.trim() }]
        : undefined;

    return {
      tag: category,
      tags,
      hashtags: tags,
      date: formatDisplayDate(displayDate) || undefined,
      dateRaw: displayDate || undefined,
      venue: kind === "event" ? venue || undefined : undefined,
      start: kind === "event" ? toIsoFromLocal(startLocal) : undefined,
      end: kind === "event" ? toIsoFromLocal(endLocal) : undefined,
      paragraphs: lines,
      images: imageUrl.trim()
        ? [{ src: imageUrl.trim(), alt: imageAltText }]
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
      setCelebrate(false);

      if (!title.trim()) {
        setError("Please add a title first.");
        setWizardStep(1);
        return;
      }
      if (kind === "page" && !pageKey) {
        setError("Please choose which website page to update.");
        setWizardStep(1);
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
      const metadata =
        kind === "page"
          ? {
              contentKey: pageKey,
              ...(seoTitle.trim() ? { seoTitle: seoTitle.trim() } : {}),
              ...(seoDescription.trim()
                ? { seoDescription: seoDescription.trim() }
                : {}),
              ...(seoKeywords.trim() ? { seoKeywords: seoKeywords.trim() } : {}),
            }
          : {
              ...(seoTitle.trim() ? { seoTitle: seoTitle.trim() } : {}),
              ...(seoDescription.trim()
                ? { seoDescription: seoDescription.trim() }
                : {}),
              ...(seoKeywords.trim() ? { seoKeywords: seoKeywords.trim() } : {}),
            };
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
        category_id: kind === "page" ? null : categoryId || null,
        cover_media_id: coverMediaId,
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
      setCelebrate(true);
      if (mode === "schedule") {
        setInfo("Scheduled. It will appear on the website at the chosen time.");
      } else if (mode === "publish") {
        setInfo("Published. Visitors can read it on the website now.");
      } else {
        setInfo("Draft saved. Come back anytime to finish and publish.");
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
      body.set("alt", imageAlt.trim() || title.trim() || file.name);
      const res = await adminFetch("/api/media", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed. Try a JPG or PNG under 20MB.");
        return;
      }
      setImageUrl(data.item.url);
      setCoverMediaId(data.item.id ?? null);
      if (!imageAlt.trim() && data.item.alt) setImageAlt(data.item.alt);
      setInfo("Photo attached. Continue to review when you are ready.");
      await loadMediaPicks();
    });
  }

  function pickCover(media: MediaPick) {
    setImageUrl(media.url);
    setCoverMediaId(media.id);
  }

  const previewLines = paragraphs
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const kindMeta = KIND_OPTIONS.find((k) => k.id === kind);

  return (
    <div className="space-y-8">
      <div ref={formTopRef}>
        <AdminPanel className="admin-fade overflow-visible">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <AdminPanelTitle
              kicker={editingId ? "Editing" : "Guided posting"}
              title={
                editingId
                  ? "Update this story"
                  : "Post something for the campus"
              }
              text={
                editingId
                  ? "Editing always includes Save draft. Use revision history to restore an earlier version."
                  : "Four easy steps. Set SEO if you want, save a draft anytime — nothing goes live until you publish."
              }
            />
            {editingId ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setShowHistory((v) => !v)}
                >
                  {showHistory ? "Hide history" : "Revision history"}
                </button>
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => {
                    resetForm();
                    setInfo("Started a new post.");
                    setCelebrate(false);
                  }}
                >
                  Start new instead
                </button>
              </div>
            ) : null}
          </div>

          {editingId && showHistory ? (
            <div className="mb-6 rounded-3xl border border-line bg-mist/40 p-4 sm:p-5">
              <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-royal">
                Revision history
              </p>
              <RevisionsPanel
                entryId={editingId}
                onRestored={() => {
                  startTransition(() => {
                    load()
                      .then(() =>
                        adminFetch(`/api/cms/${editingId}`).then(async (res) => {
                          const data = await res.json();
                          if (res.ok && data.item) loadIntoForm(data.item);
                        }),
                      )
                      .catch((e) => setError(e.message));
                  });
                }}
              />
            </div>
          ) : null}

          <GuideSteps
            steps={WIZARD_STEPS}
            current={wizardStep}
            onSelect={(index) => {
              if (index === 0) setWizardStep(0);
              if (index === 1 && canGoWrite) setWizardStep(1);
              if (index === 2 && canGoPhoto) setWizardStep(2);
              if (index === 3 && canGoPublish) setWizardStep(3);
            }}
          />

          {celebrate && info ? (
            <div className="admin-success-pop mb-6">
              <AdminAlert tone="success">{info}</AdminAlert>
            </div>
          ) : null}

          {/* STEP 0 — Choose */}
          {wizardStep === 0 ? (
            <div className="admin-step-in" key="step-0">
              <CoachNote>
                Pick one card. News for updates, Event for dates and venues,
                Page if you are updating an existing campus page.
              </CoachNote>
              <div className="grid gap-4 sm:grid-cols-2">
                {KIND_OPTIONS.map((option) => {
                  const active = kind === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setKind(option.id);
                        setWizardStep(1);
                      }}
                      className={`group overflow-hidden rounded-3xl border text-left transition hover:-translate-y-1 hover:shadow-lg ${
                        active
                          ? "border-navy shadow-md ring-2 ring-gold"
                          : "border-line bg-white"
                      }`}
                    >
                      <div className="relative h-32 overflow-hidden bg-mist">
                        <Image
                          src={option.image}
                          alt=""
                          fill
                          className="object-cover transition duration-500 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 50vw"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-navy/70 to-transparent" />
                        <p className="absolute bottom-3 left-4 text-sm font-extrabold text-white">
                          {option.title}
                        </p>
                      </div>
                      <div className="p-4">
                        <p className="text-sm leading-relaxed text-slate">
                          {option.text}
                        </p>
                        <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wider text-royal">
                          {option.where}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-6 text-center text-sm text-slate">
                Already posted something? Scroll down to find and edit it.
              </p>
            </div>
          ) : null}

          {/* STEP 1 — Write */}
          {wizardStep === 1 ? (
            <div className="admin-step-in" key="step-1">
              <CoachNote>
                Write like you are telling a coworker. One clear title, then a
                few short paragraphs. You can fix spelling later.
              </CoachNote>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-royal">
                {kindMeta?.title ?? "Story"}
                <button
                  type="button"
                  className="text-navy underline"
                  onClick={() => setWizardStep(0)}
                  disabled={Boolean(editingId)}
                >
                  Change
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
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
                    autoFocus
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
                        rows={7}
                        className={fieldClass}
                        placeholder="Write the page content. One idea per paragraph."
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className={labelClass}>
                      Category
                      <select
                        value={categoryId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setCategoryId(id);
                          const match = categories.find((c) => c.id === id);
                          setCategory(match?.name || "Campus");
                        }}
                        className={fieldClass}
                      >
                        {categories.length === 0 ? (
                          <option value="">Campus</option>
                        ) : (
                          categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))
                        )}
                      </select>
                    </label>
                    <label className={labelClass}>
                      Tags
                      <input
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                        className={fieldClass}
                        placeholder="scholarship, orientation (comma-separated)"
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

                <div className="sm:col-span-2">
                  <button
                    type="button"
                    className="text-sm font-bold text-royal underline"
                    onClick={() => setShowSeo((v) => !v)}
                  >
                    {showSeo
                      ? "Hide SEO metadata"
                      : "Set SEO metadata (optional)"}
                  </button>
                  {showSeo ? (
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <label className={`${labelClass} sm:col-span-2`}>
                        SEO title
                        <input
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          className={fieldClass}
                          placeholder={title || "Search result title"}
                        />
                      </label>
                      <label className={`${labelClass} sm:col-span-2`}>
                        SEO description
                        <textarea
                          value={seoDescription}
                          onChange={(e) => setSeoDescription(e.target.value)}
                          rows={2}
                          className={fieldClass}
                          placeholder="Short summary for search engines"
                        />
                      </label>
                      <label className={`${labelClass} sm:col-span-2`}>
                        SEO keywords
                        <input
                          value={seoKeywords}
                          onChange={(e) => setSeoKeywords(e.target.value)}
                          className={fieldClass}
                          placeholder="nu clark, campus, admissions"
                        />
                      </label>
                    </div>
                  ) : null}
                </div>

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
                      rows={7}
                      className={fieldClass}
                      placeholder={
                        "Write one idea per line.\n\nExample:\nStudents gathered for the opening program.\nFaculty and guests joined the celebration."
                      }
                    />
                  </label>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setWizardStep(0)}
                  disabled={Boolean(editingId)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className={primaryBtnClass}
                  disabled={!canGoPhoto}
                  onClick={() => setWizardStep(2)}
                >
                  Next: add a photo
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 2 — Photo */}
          {wizardStep === 2 ? (
            <div className="admin-step-in" key="step-2">
              <CoachNote>
                Photos are optional. Add alt text for accessibility, then upload
                or pick a recent photo.
              </CoachNote>

              <label className={`${labelClass} mb-4`}>
                Alt text (describe the photo)
                <input
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className={fieldClass}
                  placeholder={title.trim() || "Students at the campus lobby"}
                />
              </label>

              <div className="rounded-3xl border-2 border-dashed border-navy/15 bg-mist/50 px-5 py-8 text-center">
                <p className="text-base font-extrabold text-navy">
                  Drop or choose a photo
                </p>
                <p className="mt-1 text-sm text-slate">JPG or PNG works best</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="mx-auto mt-5 block w-full max-w-md text-sm font-semibold text-navy file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:text-xs file:font-extrabold file:uppercase file:tracking-wider file:text-white"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadInline(file);
                  }}
                />
                <button
                  type="button"
                  className={`${secondaryBtnClass} mt-4`}
                  disabled={pending}
                  onClick={() => fileRef.current?.click()}
                >
                  {pending ? "Uploading" : "Choose photo"}
                </button>
              </div>

              {mediaPicks.length > 0 ? (
                <div className="mt-5">
                  <p className={labelClass}>Or pick a recent upload</p>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {mediaPicks.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => pickCover(m)}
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
                </div>
              ) : null}

              {imageUrl ? (
                <div className="relative mt-5 aspect-[16/9] max-w-lg overflow-hidden rounded-3xl bg-mist shadow-md">
                  <Image
                    src={imageUrl}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-navy shadow"
                    onClick={() => {
                      setImageUrl("");
                      setCoverMediaId(null);
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                className="mt-4 text-sm font-bold text-royal underline"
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

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setWizardStep(1)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setWizardStep(3)}
                >
                  Skip photo
                </button>
                <button
                  type="button"
                  className={primaryBtnClass}
                  onClick={() => setWizardStep(3)}
                >
                  Next: review and publish
                </button>
              </div>
            </div>
          ) : null}

          {/* STEP 3 — Publish */}
          {wizardStep === 3 ? (
            <div className="admin-step-in" key="step-3">
              <CoachNote>
                Preview the story, save a draft anytime, publish now, or open
                schedule for a later publish. Unpublish and delete stay on the
                library list below.
              </CoachNote>

              <div className="overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-white via-mist/40 to-gold/10 shadow-sm">
                <div className="grid gap-0 lg:grid-cols-2">
                  <div className="relative min-h-[180px] bg-mist lg:min-h-full">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full min-h-[180px] items-center justify-center p-6 text-center text-sm font-semibold text-slate">
                        No photo — that is fine
                      </div>
                    )}
                  </div>
                  <div className="p-6 sm:p-8">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-royal">
                      {kindMeta?.title} preview
                    </p>
                    <h3 className="mt-2 text-2xl font-extrabold text-navy">
                      {title || "Untitled"}
                    </h3>
                    <p className="mt-2 text-sm text-slate">
                      {kind === "page"
                        ? `Page · ${pageKey}`
                        : `${category || "Campus"}${displayDate ? ` · ${formatDisplayDate(displayDate)}` : ""}`}
                      {venue ? ` · ${venue}` : ""}
                    </p>
                    <div className="mt-4 space-y-2 text-sm leading-relaxed text-navy">
                      {previewLines.length ? (
                        previewLines.slice(0, 3).map((line) => (
                          <p key={line}>{line}</p>
                        ))
                      ) : (
                        <p className="text-slate">No story text yet.</p>
                      )}
                    </div>
                    <p className="mt-4 text-xs font-semibold text-slate">
                      Goes to{" "}
                      <span className="font-bold text-royal">{previewPath}</span>
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="mt-4 text-sm font-bold text-royal underline"
                onClick={() => setShowExtras((v) => !v)}
              >
                {showExtras
                  ? "Hide schedule publication & extras"
                  : "Schedule publication, or add link / gallery"}
              </button>
              {showExtras ? (
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <p className="sm:col-span-2 text-sm text-slate">
                    Scheduling extends Publish: pick a Philippine time below,
                    then use Schedule publish.
                  </p>
                  {kind !== "page" ? (
                    <>
                      <label className={`${labelClass} sm:col-span-2`}>
                        Extra photo links (one per line)
                        <textarea
                          value={galleryUrls}
                          onChange={(e) => setGalleryUrls(e.target.value)}
                          rows={2}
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
                        Video link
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
                    Schedule publish (Philippine time)
                    <input
                      type="datetime-local"
                      value={scheduleLocal}
                      onChange={(e) => setScheduleLocal(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setWizardStep(2)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => setShowPreview(true)}
                >
                  Preview content
                </button>
                <Link
                  href={previewPath}
                  target="_blank"
                  className={secondaryBtnClass}
                >
                  Open live path
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  className={editingId ? primaryBtnClass : secondaryBtnClass}
                  onClick={() => saveEntry("draft")}
                >
                  {pending ? "Saving" : "Save draft"}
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
                    {pending ? "Publishing" : "Publish to website"}
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="mt-4">
              <AdminAlert>{error}</AdminAlert>
            </div>
          ) : null}
          {info && !celebrate ? (
            <div className="mt-4">
              <AdminAlert tone="info">{info}</AdminAlert>
            </div>
          ) : null}
        </AdminPanel>
      </div>

      {showPreview ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4">
          <div className="admin-success-pop max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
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
            {(seoTitle || seoDescription) && (
              <div className="mt-6 rounded-2xl border border-line bg-mist/50 p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-royal">
                  SEO preview
                </p>
                <p className="mt-2 text-base font-bold text-[#1a0dab]">
                  {seoTitle || title || "Untitled"}
                </p>
                <p className="text-sm text-[#006621]">{previewPath}</p>
                <p className="mt-1 text-sm text-slate">
                  {seoDescription || previewLines[0] || "No description yet."}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <AdminPanel className="admin-fade-delay">
        <AdminPanelTitle
          kicker="Your library"
          title={count === 1 ? "1 story" : `${count} stories`}
          text="Find a draft, tap Edit, and the guided steps open again with your content filled in."
        />

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterKind(f.id)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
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
          <div className="mt-6 rounded-3xl bg-gradient-to-br from-mist to-gold/10 px-5 py-12 text-center">
            <p className="text-lg font-extrabold text-navy">
              Your library is empty
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate">
              Use the steps above to post the first news story or event. It only
              takes a few minutes.
            </p>
            <button
              type="button"
              className={`${primaryBtnClass} mt-5`}
              onClick={() => {
                resetForm();
                formTopRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Start a post
            </button>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {items.map((item) => {
              const href = publicPathForEntry(
                item.type,
                item.slug,
                item.metadata,
              );
              const itemKind = kindFromType(item.type);
              const kindLabel =
                itemKind === "event"
                  ? "Event"
                  : itemKind === "page"
                    ? "Page"
                    : itemKind === "research"
                      ? "Research"
                      : "News";
              return (
                <li
                  key={item.id}
                  className="rounded-3xl border border-line bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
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
                        {href}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={primaryBtnClass}
                      onClick={() => loadIntoForm(item)}
                    >
                      Edit
                    </button>
                    {item.status !== "published" ||
                    (item.published_at &&
                      new Date(item.published_at).getTime() > Date.now()) ? (
                      <button
                        type="button"
                        className={secondaryBtnClass}
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            setError(null);
                            const res = await adminFetch(`/api/cms/${item.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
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
                            setInfo(`Now live: ${href}`);
                            setCelebrate(true);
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
                          View live
                        </Link>
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          disabled={pending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await adminFetch(
                                `/api/cms/${item.id}`,
                                {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({ status: "draft" }),
                                },
                              );
                              if (!res.ok) {
                                const data = await res.json();
                                setError(data.error || "Could not unpublish");
                                return;
                              }
                              setInfo("Removed from the website. Saved as draft.");
                              await load();
                            });
                          }}
                        >
                          Unpublish
                        </button>
                      </>
                    )}
                    {item.status !== "archived" ? (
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
                              body: JSON.stringify({ status: "archived" }),
                            });
                            if (!res.ok) {
                              const data = await res.json();
                              setError(data.error || "Could not archive");
                              return;
                            }
                            setInfo("Archived. Hidden from the public site.");
                            await load();
                          });
                        }}
                      >
                        Archive
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={dangerBtnClass}
                      disabled={pending || deleting}
                      onClick={() => {
                        setError(null);
                        setDeleteTarget(item);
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

      <ConfirmDialog
        open={!!deleteTarget}
        title="Confirm Deletion"
        itemName={deleteTarget?.title}
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleting(true);
          setError(null);
          startTransition(async () => {
            try {
              const res = await adminFetch(`/api/cms/${target.id}`, { method: "DELETE" });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                setError((data as { error?: string }).error || "Could not delete this item. Please try again.");
                return;
              }
              if (editingId === target.id) resetForm();
              setDeleteTarget(null);
              setInfo("Deleted successfully.");
              await load();
            } catch {
              setError("Could not delete this item. Please try again.");
            } finally {
              setDeleting(false);
            }
          });
        }}
      />
    </div>
  );
}
