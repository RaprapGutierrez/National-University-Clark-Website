"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** The National University logo shown on the splash screen (file in /public). */
const LOGO = "/nu-logo.png";

/** How long the splash stays on screen, in milliseconds. */
export const SPLASH_MS = 1600;

/** A shorter time for people who turned on "reduce motion". */
export const SPLASH_REDUCED_MS = 600;

export function splashDuration() {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return SPLASH_REDUCED_MS;
  }
  return SPLASH_MS;
}

export const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const COPY = {
  in: {
    title: "Welcome back",
    text: "Opening your publishing desk…",
  },
  out: {
    title: "Signing you out",
    text: "See you again soon.",
  },
} as const;

/**
 * Full screen splash with the NU logo. Show it right after signing in
 * (mode "in") or while signing out (mode "out").
 */
export function SplashScreen({ mode }: { mode: "in" | "out" }) {
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const copy = COPY[mode];

  useEffect(() => {
    setMounted(true);
    // Start the animations on the next frame so they play from the beginning.
    const id = requestAnimationFrame(() => setReady(true));
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = previous;
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-label={`${copy.title}. ${copy.text}`}
      className={`fixed inset-0 z-[300] grid place-items-center overflow-hidden bg-navy text-white transition-opacity duration-300 motion-reduce:transition-none ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* soft shapes, same style as the sign in page */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rotate-45 bg-gold/90"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[28px] border-gold/10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 bottom-16 h-40 w-40 rounded-full bg-royal/30"
      />

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div
          className={`relative grid h-32 w-32 place-items-center transition duration-700 ease-out motion-reduce:transition-none sm:h-36 sm:w-36 ${
            ready ? "scale-100 opacity-100" : "scale-90 opacity-0"
          }`}
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-gold/25 motion-reduce:animate-none"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-white/10 ring-2 ring-gold/60"
          />
          <span className="relative block h-20 w-20 sm:h-24 sm:w-24">
            <Image
              src={LOGO}
              alt="National University"
              fill
              priority
              sizes="96px"
              className="object-contain"
            />
          </span>
        </div>

        <p
          className={`mt-8 text-3xl font-extrabold tracking-tight transition duration-700 delay-150 ease-out motion-reduce:transition-none sm:text-4xl ${
            ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          {copy.title}
        </p>
        <p
          className={`mt-2 text-base text-white/80 transition duration-700 delay-300 ease-out motion-reduce:transition-none ${
            ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          {copy.text}
        </p>

        <div
          aria-hidden="true"
          className="mt-8 h-1.5 w-56 overflow-hidden rounded-full bg-white/15"
        >
          <div
            className="h-full rounded-full bg-gold ease-out motion-reduce:transition-none"
            style={{
              width: ready ? "100%" : "0%",
              transitionProperty: "width",
              transitionDuration: `${splashDuration() - 200}ms`,
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
