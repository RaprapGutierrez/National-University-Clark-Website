"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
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
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

type MediaItem = {
  id: string;
  filename: string;
  path: string;
  mime_type: string | null;
  size_bytes: number | null;
  alt: string | null;
  folder: string;
  url: string;
  created_at: string;
};

export function MediaManager() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [count, setCount] = useState(0);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const res = await adminFetch("/api/media");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load photos");
    setItems(data.items);
    setCount(data.count);
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
    });
  }, []);

  function uploadFile(file: File) {
    const body = new FormData();
    body.set("file", file);
    body.set("folder", "uploads");
    body.set("alt", alt || file.name);
    startTransition(async () => {
      setError(null);
      setInfo(null);
      const res = await adminFetch("/api/media", {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed. Please try another file.");
        return;
      }
      setAlt("");
      setFileName(null);
      if (fileRef.current) fileRef.current.value = "";
      setInfo(
        "Photo uploaded. Copy the link below, or open Stories and attach it there.",
      );
      setStep(2);
      await load();
    });
  }

  return (
    <div className="space-y-8">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Photos"
          title="Upload a campus photo"
          text="Three quick steps. Prefer attaching photos inside Stories? That works too."
        />

        <GuideSteps
          steps={[
            { id: "pick", label: "Choose", hint: "Pick a file" },
            { id: "upload", label: "Upload", hint: "Send it up" },
            { id: "use", label: "Use it", hint: "Copy or attach" },
          ]}
          current={step}
        />

        <CoachNote>
          Tip: while writing a story, you can upload a photo in step 3 there —
          no need to leave Stories.
        </CoachNote>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) {
              setFileName(file.name);
              setStep(1);
              if (fileRef.current) {
                const dt = new DataTransfer();
                dt.items.add(file);
                fileRef.current.files = dt.files;
              }
            }
          }}
          className={`rounded-3xl border-2 border-dashed px-5 py-10 text-center transition ${
            dragOver ? "border-gold bg-gold/10" : "border-navy/15 bg-mist/50"
          }`}
        >
          <p className="text-base font-extrabold text-navy">
            Drop a photo here
          </p>
          <p className="mt-1 text-sm text-slate">or click Choose file below</p>
          <input
            ref={fileRef}
            name="file"
            type="file"
            accept="image/*"
            className="mx-auto mt-5 block w-full max-w-md text-sm font-semibold text-navy file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:text-xs file:font-extrabold file:uppercase file:tracking-wider file:text-white"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setFileName(file?.name ?? null);
              if (file) setStep(1);
            }}
          />
          {fileName ? (
            <p className="mt-3 text-sm font-semibold text-royal">
              Selected: {fileName}
            </p>
          ) : null}
        </div>

        <label className={`${labelClass} mt-5`}>
          Add alt text (optional, recommended)
          <input
            placeholder="Example: Students at the campus lobby"
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            className={fieldClass}
          />
        </label>
        <p className="mt-1 text-sm text-slate">
          Alt text helps screen readers and search. You can also edit it after
          upload on each photo card.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            className={primaryBtnClass}
            onClick={() => {
              const file = fileRef.current?.files?.[0];
              if (!file) {
                setError("Please choose a photo first.");
                return;
              }
              uploadFile(file);
            }}
          >
            {pending ? "Uploading" : "Upload photo"}
          </button>
          <Link href="/admin/cms" className={secondaryBtnClass}>
            Go write a story
          </Link>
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
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <AdminPanelTitle
            kicker="Library"
            title={count === 1 ? "1 photo" : `${count} photos`}
            text="Copy a link, then paste it when adding a photo to a story."
          />
          <button
            type="button"
            onClick={() =>
              startTransition(() => {
                load().catch((e) => setError(e.message));
              })
            }
            className={secondaryBtnClass}
          >
            Refresh
          </button>
        </div>

        {count === 0 ? (
          <div className="rounded-2xl bg-mist/70 px-5 py-10 text-center">
            <p className="text-lg font-extrabold text-navy">No photos yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate">
              Upload your first campus photo above. Photos already on the
              website folders are separate until you upload them here.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const isImage = item.mime_type?.startsWith("image/");
              return (
                <li
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center bg-mist">
                    {isImage ? (
                      <Image
                        src={item.url}
                        alt={item.alt || item.filename}
                        fill
                        unoptimized
                        className="object-contain p-3"
                      />
                    ) : (
                      <span className="px-3 text-center text-sm font-semibold text-slate">
                        File
                      </span>
                    )}
                  </div>
                  <div className="space-y-2 p-4">
                    <p className="truncate text-sm font-extrabold text-navy">
                      {item.filename}
                    </p>
                    <label className="block text-xs font-bold text-navy">
                      Alt text
                      <input
                        defaultValue={item.alt || ""}
                        key={`${item.id}-${item.alt || ""}`}
                        className={`${fieldClass} mt-1`}
                        placeholder="Describe the photo"
                        onBlur={(e) => {
                          const next = e.target.value.trim();
                          if (next === (item.alt || "")) return;
                          startTransition(async () => {
                            const res = await adminFetch(
                              `/api/media/${item.id}`,
                              {
                                method: "PATCH",
                                headers: {
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify({ alt: next || null }),
                              },
                            );
                            if (!res.ok) {
                              const data = await res.json();
                              setError(data.error || "Could not update alt");
                              return;
                            }
                            setInfo("Alt text saved.");
                            await load();
                          });
                        }}
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(item.url);
                          setCopied(item.id);
                          setInfo("Link copied. Paste it in Stories.");
                          setTimeout(() => setCopied(null), 1500);
                        }}
                        className={secondaryBtnClass}
                      >
                        {copied === item.id ? "Copied" : "Copy link"}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => {
                          setError(null);
                          setDeleteTarget(item);
                        }}
                        className={dangerBtnClass}
                      >
                        Delete
                      </button>
                    </div>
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
        itemName={deleteTarget?.filename}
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
              const res = await adminFetch(`/api/media/${target.id}`, { method: "DELETE" });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                setError((data as { error?: string }).error || "Could not delete this photo. Please try again.");
                return;
              }
              setDeleteTarget(null);
              setInfo("Deleted successfully.");
              await load();
            } catch {
              setError("Could not delete this photo. Please try again.");
            } finally {
              setDeleting(false);
            }
          });
        }}
      />
    </div>
  );
}
