"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import ImageLightbox from "@/components/events/ImageLightbox";

type Item = { src: string; alt: string; caption?: string };

export default function AutoCarousel({
  items,
  interval = 4000,
  dark = false,
  aspectClass = "aspect-[4/3] sm:aspect-video",
}: {
  items: Item[];
  interval?: number;
  dark?: boolean;
  /** Tailwind aspect classes for the picture frame */
  aspectClass?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearInterval(id);
  }, [paused, count, interval]);

  const go = (i: number) => setIndex((i + count) % count);
  const current = items[index];
  const useDots = count > 1 && count <= 8;
  const useCounter = count > 8;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Photo carousel"
    >
      <div
        className={`relative ${aspectClass} overflow-hidden rounded-2xl border-2 border-gold bg-black`}
      >
        {items.map((img, i) => {
          // Only render the current slide and its neighbours so we don't load every photo at once
          const near =
            i === index ||
            i === (index + 1) % count ||
            i === (index - 1 + count) % count;
          if (!near) return null;
          return (
            <div
              key={img.src}
              inert={i !== index}
              aria-hidden={i !== index}
              className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
                i === index ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <ImageLightbox
                src={img.src}
                alt={img.alt}
                className="relative block h-full w-full"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(min-width: 1024px) 480px, 100vw"
                  draggable={false}
                  className="select-none object-contain"
                />
              </ImageLightbox>
            </div>
          );
        })}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-xl font-bold text-white transition hover:bg-black/70"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-xl font-bold text-white transition hover:bg-black/70"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <p
          aria-live="polite"
          className={`min-w-0 truncate text-sm font-semibold ${
            dark ? "text-white/80" : "text-slate"
          }`}
        >
          {/* With many photos the counter is enough, so skip the caption */}
          {useCounter ? "" : current.caption}
        </p>

        {useDots && (
          <div className="flex shrink-0 gap-1.5">
            {items.map((img, i) => (
              <button
                key={img.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to photo ${i + 1}`}
                aria-current={i === index}
                className={`h-2.5 rounded-full transition-all ${
                  i === index
                    ? "w-6 bg-gold"
                    : dark
                      ? "w-2.5 bg-white/40 hover:bg-white/70"
                      : "w-2.5 bg-navy/30 hover:bg-navy/60"
                }`}
              />
            ))}
          </div>
        )}

        {useCounter && (
          <p
            className={`shrink-0 text-sm font-bold ${
              dark ? "text-gold" : "text-navy"
            }`}
          >
            {index + 1} / {count}
          </p>
        )}
      </div>
    </div>
  );
}
