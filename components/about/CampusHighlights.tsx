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
  slides: Slide[];
};

const views: View[] = [
  {
    name: "Campus",
    icon: "building",
    caption: "Clark Tech Hub 8, SM City Clark Expansion",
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
    slides: [
      {
        src: "/about/campus-2.webp",
        alt: "Students gathered in a hall for a campus event",
      },
    ],
  },
];

const AUTO_MS = 5000;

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
        <div
          role="presentation"
          className="mb-4 flex flex-wrap gap-x-5 gap-y-1 border-b border-white/15"
        >
          {views.map(({ name, icon }, i) => (
            <label key={name} className="relative cursor-pointer">
              <input
                type="radio"
                name={group}
                value={name}
                checked={selected === i}
                onChange={() => choose(i)}
                className="peer sr-only"
              />
              <span className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-0.5 text-sm font-semibold text-white/65 transition-colors hover:text-white peer-checked:border-gold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-gold">
                <AboutIcon
                  name={icon}
                  className="hidden size-3.5 shrink-0 min-[380px]:block"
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
          className="relative aspect-[5/4] overflow-hidden rounded-[1.35rem] bg-[#101f44] shadow-[0_28px_60px_-28px_rgba(0,0,0,0.55)] ring-1 ring-white/15 sm:aspect-[4/3]"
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
          <div
            key={view.name}
            className="flex h-full transition-transform duration-700 ease-out motion-reduce:transition-none"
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
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="120px"
                  className="scale-125 object-cover opacity-70 blur-2xl"
                />
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  preload={selected === 0 && i === 0}
                  sizes="(min-width: 1232px) 660px, (min-width: 768px) 57vw, 100vw"
                  className="object-cover object-center"
                />
              </div>
            ))}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0a1538]/85 via-[#0a1538]/35 to-transparent"
          />

          {multiple && (
            <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5">
                {view.slides.map((slide, i) => (
                  <button
                    key={slide.src}
                    type="button"
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => setIndex(i)}
                    className={`h-1 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                      i === index
                        ? "w-7 bg-gold"
                        : "w-2.5 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>
              <span className="rounded-full bg-black/35 px-2.5 py-1 text-xs font-semibold tabular-nums text-white/95 backdrop-blur-sm">
                {index + 1} / {total}
              </span>
            </div>
          )}
        </div>
        <figcaption className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-white/85">
          <span aria-live="polite" className="max-w-[34ch] leading-snug">
            {view.caption}
          </span>
          <a
            href={campusMap}
            className="inline-flex min-h-8 items-center gap-2 font-semibold text-gold underline-offset-4 transition-colors hover:text-[#ffe27a] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Get directions <AboutIcon name="external" />
          </a>
        </figcaption>
      </figure>
    </div>
  );
}
