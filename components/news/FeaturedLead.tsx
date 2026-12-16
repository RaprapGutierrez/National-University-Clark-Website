"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { CommentThread } from "@/components/comments/CommentThread";
import type { StoryTeaserData } from "@/lib/story";

/**
 * Lead story. Cover size is fixed — expanding copy must never stretch the
 * image column (that was the “zoom” when Continue reading was pressed).
 */
export default function FeaturedLead({
  story,
  editKind,
}: {
  story: StoryTeaserData;
  /** Set on pages whose posts can be edited in the website editor. */
  editKind?: "news" | "research";
}) {
  const [open, setOpen] = useState(false);

  return (
    <article
      id={story.slug}
      data-cms-post={editKind ? `${editKind}:${story.slug}` : undefined}
      className="scroll-mt-[var(--site-header-offset)] border-b border-line bg-[#f7f5ef]"
    >
      <div className="mx-auto grid max-w-6xl items-start gap-0 px-4 py-8 sm:px-5 sm:py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10 lg:py-12">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-navy shadow-[0_24px_48px_-28px_rgba(16,31,85,0.45)] ring-1 ring-navy/10 lg:aspect-auto lg:h-[22rem] lg:self-start">
          {story.image && (
            <Image
              src={story.image.src}
              alt={story.image.alt}
              fill
              priority
              sizes="(min-width: 1280px) 560px, (min-width: 1024px) 48vw, 100vw"
              className="object-cover object-center"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a1538]/55 to-transparent"
          />
        </div>

        <div className="flex min-w-0 flex-col justify-center py-6 lg:py-2">
          <p className="text-[11px] font-bold tracking-[0.2em] text-royal uppercase">
            {story.tag}
            {story.date ? ` · ${story.date}` : ""}
            {story.venue ? ` · ${story.venue}` : ""}
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-tight tracking-tight text-navy sm:text-4xl">
            {story.title}
          </h2>
          {!open && (
            <p className="mt-4 text-base leading-relaxed text-slate">
              {story.summary}
            </p>
          )}
          {open && (
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate sm:text-base">
              {story.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="rounded-full bg-navy px-5 py-2.5 text-[11px] font-bold tracking-[0.16em] text-white uppercase transition hover:bg-royal"
            >
              {open ? "Collapse" : "Continue reading"}
            </button>
            {story.href && (
              <a
                href={story.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 self-center text-[11px] font-bold tracking-[0.16em] text-navy/60 uppercase underline-offset-4 hover:text-navy hover:underline"
              >
                Source
                <Icon name="external" className="size-3.5" />
              </a>
            )}
          </div>
          {open ? (
            <CommentThread
              slug={story.slug}
              type={editKind === "research" ? "research" : "news"}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
