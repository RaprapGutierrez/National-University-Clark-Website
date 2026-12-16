"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Slide = { src: string; alt: string };

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = () => setReduceMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4500);
    return () => clearInterval(t);
  }, [reduceMotion, slides.length]);

  // If photos were removed in the CMS while the page was open
  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  if (slides.length === 0) return null;

  const active = slides[safeIndex];
  const prev = slides[(safeIndex - 1 + slides.length) % slides.length];
  const next = slides[(safeIndex + 1) % slides.length];
  const visible = reduceMotion
    ? [active]
    : [prev, active, next].filter(
        (s, i, arr) => arr.findIndex((x) => x.src === s.src) === i,
      );

  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl bg-navy/70 shadow-xl ring-1 ring-white/25">
      {visible.map((s) => {
        const i = slides.findIndex((slide) => slide.src === s.src);
        const isActive = i === safeIndex;
        return (
          <Image
            key={s.src}
            src={s.src}
            alt={s.alt}
            fill
            priority={i === 0}
            loading={i === 0 ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 540px, 100vw"
            className={`object-cover object-center transition-opacity duration-700 motion-reduce:transition-none ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
          />
        );
      })}
      <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === safeIndex}
            className={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${
              i === safeIndex ? "w-6 bg-gold" : "w-2.5 bg-white/70"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
