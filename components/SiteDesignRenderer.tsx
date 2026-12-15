"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { emptySiteDesign } from "@/lib/cms/site-design";
import type { SectionRef } from "@/lib/cms/site-design-refs";
import { applySiteDesign } from "@/lib/site-design-dom";

type DesignResponse = {
  design?: unknown;
  refs?: SectionRef[];
};

const cache = new Map<string, { at: number; data: Promise<DesignResponse> }>();

function load(path: string): Promise<DesignResponse> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 60_000) return hit.data;
  const data = fetch(`/api/site-design?path=${encodeURIComponent(path)}`)
    .then((r) => (r.ok ? (r.json() as Promise<DesignResponse>) : {}))
    .catch(() => ({}));
  cache.set(path, { at: Date.now(), data });
  return data;
}

/** Mounted once in the public layout. Does nothing in the CMS editor. */
export default function SiteDesignRenderer() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (new URLSearchParams(window.location.search).has("nu-edit")) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;
    let timer = 0;

    load(pathname).then((json) => {
      if (cancelled) return;
      const design = json.design
        ? (json.design as ReturnType<typeof emptySiteDesign>)
        : emptySiteDesign();
      const refs = json.refs ?? [];
      // Wait for the page to be in the DOM, then apply once.
      timer = window.setTimeout(() => {
        if (cancelled) return;
        cleanup = applySiteDesign(document, design, refs);
      }, 60);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
