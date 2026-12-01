"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { campusExterior, campusMap } from "@/lib/about";
import { AboutIcon } from "./AboutIcon";

type Slide = { src: string; alt: string };

type View = {
  name: string;
  icon: "building" | "book" | "users";
  caption: string;
  // where the photo is anchored when it is cropped to the wide frame
  position: string;
  slides: Slide[];
};

const views: View[] = [
  {
    name: "Campus",
    icon: "building",
    caption: "Clark Tech Hub 8, SM City Clark Expansion",
    position: "object-[center_40%]",
    slides: [
      { src: campusExterior.src, alt: campusExterior.alt },
      {
        src: "/about/hero/campus-01.jpg",
        alt: "NU Clark building seen from the garden walkway",
      },
      { src: "/about/hero/campus-02.jpg", alt: "NU Clark main entrance" },
      {
        src: "/about/hero/campus-03.jpg",
        alt: "NU Clark building facade against the sky",
      },
      {
        src: "/about/hero/campus-04.jpg",
        alt: "NU Clark campus building and landscaped walkway",
      },
    ],
  },
  {
    name: "Classrooms",
    icon: "book",
    caption: "Classrooms and laboratories at NU Clark",
    position: "object-[center_70%]",
    slides: [
      {
        src: "/about/hero/classroom-01.jpg",
        alt: "Lecture room with long wooden tables",
      },
      {
        src: "/about/hero/classroom-02.jpg",
        alt: "Laboratory with long black tables",
      },
      {
        src: "/about/hero/classroom-03.jpg",
        alt: "Classroom with blue chairs",
      },
      {
        src: "/about/hero/classroom-04.jpg",
        alt: "Science laboratory with microscopes",
      },
      {
        src: "/about/hero/classroom-05.jpg",
        alt: "Collaborative room with round tables",
      },
      {
        src: "/about/hero/classroom-06.jpg",
        alt: "Laboratory workbench with stools",
      },
      {
        src: "/about/hero/classroom-07.jpg",
        alt: "Classroom with rows of desks",
      },
      {
        src: "/about/hero/classroom-08.jpg",
        alt: "Wide laboratory room with long tables",
      },
      {
        src: "/about/hero/classroom-09.jpg",
        alt: "Laboratory with a demonstration table",
      },
      {
        src: "/about/hero/classroom-10.jpg",
        alt: "Classroom with blue desks and chairs",
      },
      {
        src: "/about/hero/classroom-11.jpg",
        alt: "Large classroom with blue chairs",
      },
      { src: "/about/hero/classroom-12.jpg", alt: "Computer laboratory" },
      {
        src: "/about/hero/classroom-13.jpg",
        alt: "Classroom with blue chairs and desks",
      },
      {
        src: "/about/hero/classroom-14.jpg",
        alt: "Room with a long wooden table and stools",
      },
    ],
  },
  {
    name: "Events",
    icon: "users",
    caption: "Students gathered for a campus event",
    position: "object-center",
    slides: [
      {
        src: "/about/campus-2.webp",
        alt: "Students gathered in a hall for a campus event",
      },
    ],
  },
];

const AUTO_MS = 1000;

export function CampusHighlights() {
  const group = useId();
  const [selected, setSelected] = useState(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);

  const view = views[selected];
  const total = view.slides.length;
  const multiple = total > 1;

  function go(amount: number) {
    setIndex((current) => (current + amount + total) % total);
  }

  function choose(next: number) {
    setSelected(next);
    setIndex(0);
  }

  // Slide by itself every few seconds. Stops while the pointer or keyboard
  // focus is on the photo, and never runs if the visitor prefers less motion.
  useEffect(() => {
    if (!multiple || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % total);
    }, AUTO_MS);
    return () => clearInterval(timer);
  }, [multiple, paused, total, selected]);

  return (
    <div className="min-w-0 text-white">
      <fieldset className="min-w-0">
        <legend className="sr-only">Choose a campus photo</legend>
        <div className="grid grid-cols-3 divide-x divide-white/20 bg-[#14286a]">
          {views.map(({ name, icon }, i) => (
            <label key={name} className="relative block cursor-pointer">
              <input
                type="radio"
                name={group}
                value={name}
                checked={selected === i}
                onChange={() => choose(i)}
                className="peer sr-only"
              />
              <span className="flex min-h-11 items-center justify-center gap-2 border-t-2 border-transparent px-1 py-2 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10 peer-checked:border-gold peer-checked:bg-white/15 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-gold">
                <AboutIcon
                  name={icon}
                  className="hidden size-4 shrink-0 min-[380px]:block"
                />
                {name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <figure>
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label={`${view.name} photos`}
          className="relative aspect-[16/9] overflow-hidden bg-[#101f44]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={(event) => {
            if (event.target.matches(":focus-visible")) setPaused(true);
          }}
          onBlur={() => setPaused(false)}
          onTouchStart={(event) => setTouchX(event.touches[0].clientX)}
          onTouchEnd={(event) => {
            if (touchX === null || !multiple) return;
            const delta = event.changedTouches[0].clientX - touchX;
            if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
            setTouchX(null);
          }}
          onKeyDown={(event) => {
            if (!multiple) return;
            if (event.key === "ArrowLeft") go(-1);
            if (event.key === "ArrowRight") go(1);
          }}
        >
          {/* key resets the track when the tab changes */}
          <div
            key={view.name}
            className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {view.slides.map((slide, i) => (
              <div
                key={slide.src}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${total}`}
                aria-hidden={i !== index}
                className="relative h-full w-full shrink-0"
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  preload={selected === 0 && i === 0}
                  sizes="(min-width: 1232px) 660px, (min-width: 768px) 57vw, 100vw"
                  className={`object-cover ${view.position}`}
                />
              </div>
            ))}
          </div>

          {multiple && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => go(-1)}
                className="absolute top-1/2 left-2 grid size-10 -translate-y-1/2 place-items-center bg-[#101f55]/80 text-white transition-colors hover:bg-[#101f55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <AboutIcon name="arrow-left" className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => go(1)}
                className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center bg-[#101f55]/80 text-white transition-colors hover:bg-[#101f55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <AboutIcon name="arrow-right" className="size-5" />
              </button>
              <span
                aria-hidden="true"
                className="absolute right-2 bottom-2 bg-[#101f55]/80 px-2.5 py-1 text-xs font-semibold tabular-nums"
              >
                {index + 1} / {total}
              </span>
            </>
          )}
        </div>
        <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 text-sm text-white/90">
          <span aria-live="polite">{view.caption}</span>
          <a
            href={campusMap}
            className="inline-flex min-h-8 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Get directions <AboutIcon name="external" />
          </a>
        </figcaption>
      </figure>
    </div>
  );
}
