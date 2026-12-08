"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Shows the words and photos that staff changed with the website editor
 * ("edit anything"). It sits once in app/layout.tsx and does nothing when
 * nothing was changed. It never inserts HTML: only plain text and photo
 * addresses, which the server has already checked.
 */

type Overrides = { texts: Record<string, string>; images: Record<string, string> };

const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "HTML", "HEAD", "TITLE"]);
const cache = new Map<string, { at: number; data: Promise<Overrides> }>();

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

function imagePath(src: string): string {
  try {
    const u = new URL(src, "http://local");
    if (u.pathname === "/_next/image") return imagePath(u.searchParams.get("url") ?? "");
    return u.origin === "http://local" ? u.pathname : u.href;
  } catch {
    return src;
  }
}

function load(path: string): Promise<Overrides> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 60_000) return hit.data;
  const data = fetch(`/api/page-overrides?path=${encodeURIComponent(path)}`)
    .then((r) => (r.ok ? (r.json() as Promise<Overrides>) : { texts: {}, images: {} }))
    .catch(() => ({ texts: {}, images: {} }));
  cache.set(path, { at: Date.now(), data });
  return data;
}

function apply(ov: Overrides) {
  const body = document.body;
  if (!body) return;

  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || SKIP.has(parent.tagName)) continue;
    const raw = node.nodeValue ?? "";
    const key = norm(raw);
    if (!key) continue;
    const rep = ov.texts[key];
    if (rep === undefined || rep === key) continue;
    const lead = /^\s*/.exec(raw)?.[0] ?? "";
    const trail = /\s*$/.exec(raw)?.[0] ?? "";
    node.nodeValue = lead + rep + trail;
  }

  document.querySelectorAll("img").forEach((img) => {
    const rep = ov.images[imagePath(img.getAttribute("src") ?? "")];
    if (!rep || img.getAttribute("src") === rep) return;
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.setAttribute("src", rep);
  });
}

export default function PageOverrides() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    // The website editor shows the page itself and applies the changes on its own
    if (new URLSearchParams(window.location.search).has("nu-edit")) return;

    let cancelled = false;
    let observer: MutationObserver | null = null;
    let frame = 0;

    load(pathname).then((ov) => {
      if (cancelled) return;
      if (Object.keys(ov.texts).length === 0 && Object.keys(ov.images).length === 0) return;

      const run = () => apply(ov);
      // a moment after the page is ready, then again whenever the page changes
      setTimeout(run, 0);
      observer = new MutationObserver(() => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          run();
        });
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["src", "srcset"],
      });
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
