"use client";

import { useEffect, useState, type ReactNode } from "react";

const hideDistance = 72;
const showDistance = 48;
const topReveal = 24;

export function ScrollHeader({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let previousY = Math.max(window.scrollY, 0);
    let ticking = false;
    const desktopMq = window.matchMedia("(min-width: 1024px)");

    function updateVisibility() {
      // Mobile stays pinned — hide-on-scroll caused jumpy layout with the sticky bar.
      if (!desktopMq.matches) {
        setHidden(false);
        previousY = Math.max(window.scrollY, 0);
        ticking = false;
        return;
      }

      const currentY = Math.max(window.scrollY, 0);
      const distance = currentY - previousY;

      if (currentY <= topReveal) {
        previousY = currentY;
        setHidden(false);
      } else if (distance >= hideDistance) {
        previousY = currentY;
        setHidden(true);
      } else if (distance <= -showDistance) {
        previousY = currentY;
        setHidden(false);
      }
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateVisibility);
    }

    function onMqChange() {
      if (!desktopMq.matches) setHidden(false);
      previousY = Math.max(window.scrollY, 0);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    desktopMq.addEventListener("change", onMqChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      desktopMq.removeEventListener("change", onMqChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.siteNavHidden = hidden ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.siteNavHidden;
    };
  }, [hidden]);

  // Stay visible while a desktop mega-menu is open, or while the header is
  // hovered/focused — otherwise hide-on-scroll clips or detaches the dropdown.
  const stayOpen =
    "has-[[data-desktop-nav-open]]:translate-y-0 has-[[data-desktop-nav-open]]:pointer-events-auto has-[:hover]:translate-y-0 has-[:hover]:pointer-events-auto has-[:focus-within]:translate-y-0 has-[:focus-within]:pointer-events-auto";

  return (
    <header
      data-site-header=""
      data-about-nav-hidden={hidden}
      className={`sticky top-0 z-50 overflow-visible transition-transform duration-200 ease-out motion-reduce:transition-none ${
        hidden
          ? `pointer-events-none -translate-y-full ${stayOpen}`
          : "translate-y-0"
      }`}
    >
      {children}
    </header>
  );
}
