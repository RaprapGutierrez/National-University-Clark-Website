"use client";

import {
  fontStylesheetUrl,
  siteDesignCss,
  type SiteDesign,
} from "@/lib/cms/site-design";
import { imagePath, type SectionRef } from "@/lib/cms/site-design-refs";

/**
 * Applies the saved visual design to a document. Used by the public renderer
 * and by the Website editor's live preview. It only adds CSS, data attributes,
 * inert shape spans, and custom text sections — never code or HTML strings.
 */

type Options = {
  showBoundaries?: boolean;
  selectedId?: string | null;
};

function norm(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function boundaryFor(el: Element): HTMLElement | null {
  // The site header is never a design section.
  if (el.closest("[data-site-header]")) return null;
  // A locked hero (e.g. the home banner) IS a section, but only the lock root
  // itself, never an inner <section>. Unsafe layout rules are neutralised for
  // it in applySiteDesign, so it stays editable without breaking.
  const lock = el.closest("[data-cms-design-lock]");
  // Cast instead of instanceof: in the editor the page lives in an iframe,
  // and its elements are not instances of the parent window's HTMLElement.
  if (lock) return lock as HTMLElement;

  let node: Element | null = el;
  while (node && node.tagName !== "BODY") {
    if (/^(SECTION|ARTICLE|HEADER|LI)$/.test(node.tagName))
      return node as HTMLElement;
    node = node.parentElement;
  }
  return el as HTMLElement;
}

function markSections(doc: Document, refs: SectionRef[]) {
  const marked = new Set<string>();
  // Parts with no text of their own (cards, footer) mark themselves in the markup.
  doc.querySelectorAll("[data-cms-design-static]").forEach((el) => {
    const id = el.getAttribute("data-cms-design-static");
    if (!id || el.hasAttribute("data-cms-design-section")) return;
    el.setAttribute("data-cms-design-section", id);
    marked.add(id);
  });
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const texts: { node: Text; value: string }[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) continue;
    const value = norm(node.nodeValue ?? "");
    if (value) texts.push({ node: node as Text, value });
  }

  for (const ref of refs) {
    if (marked.has(ref.id)) continue;
    const needles = ref.texts.filter((t) => t.length >= 8).slice(0, 12);
    let found: HTMLElement | null = null;
    for (const needle of needles) {
      const hit = texts.find((item) => item.value.includes(needle));
      if (!hit?.node.parentElement) continue;
      found = boundaryFor(hit.node.parentElement);
      if (found) break;
    }
    if (!found && ref.images.length > 0) {
      const image = Array.from(doc.querySelectorAll("img")).find((img) =>
        ref.images.includes(
          imagePath(
            img.getAttribute("data-cms-orig-src") ??
              img.getAttribute("src") ??
              "",
          ),
        ),
      );
      if (image) found = boundaryFor(image);
    }
    if (found && !found.hasAttribute("data-cms-design-section")) {
      found.setAttribute("data-cms-design-section", ref.id);
      marked.add(ref.id);
    }
  }
}

function addCustomSections(
  doc: Document,
  design: SiteDesign,
  refs: SectionRef[],
) {
  const main = doc.querySelector("main");
  if (!main || design.customSections.length === 0) return;
  const here = doc.location.pathname.replace(/\/+$/, "") || "/";
  for (const section of design.customSections) {
    if (section.path !== "*" && section.path !== here) continue;
    const id = `cms-design-custom-${section.id}`;
    if (doc.getElementById(id)) continue;
    const el = doc.createElement("section");
    el.id = id;
    el.setAttribute("data-cms-design-section", section.id);
    el.setAttribute("data-cms-design-custom", "");
    el.className =
      "mx-auto max-w-6xl px-5 py-10 sm:px-5 sm:py-14 [&+footer]:mt-0";

    const copy = doc.createElement("div");
    copy.setAttribute("data-design-copy", "");
    copy.className = "mx-auto max-w-3xl text-center";
    const title = doc.createElement("h2");
    title.className =
      "font-serif text-3xl font-extrabold text-navy sm:text-4xl";
    title.textContent = section.title;
    const text = doc.createElement("p");
    text.className = "mt-4 text-base leading-relaxed text-slate";
    text.textContent = section.text;
    copy.append(title, text);
    el.append(copy);

    if (section.image) {
      const media = doc.createElement("div");
      media.setAttribute("data-design-media", "");
      media.className = "mt-6 overflow-hidden rounded-3xl";
      media.style.backgroundImage = `url("${section.image}")`;
      media.style.backgroundSize = "cover";
      media.style.backgroundPosition = "center";
      media.style.minHeight = "260px";
      el.append(media);
    }

    const anchor = section.after
      ? doc.querySelector(`[data-cms-design-section="${section.after}"]`)
      : null;
    if (anchor?.parentElement)
      anchor.parentElement.insertBefore(el, anchor.nextSibling);
    else main.append(el);
  }
  void refs;
}

function addShapes(doc: Document, design: SiteDesign) {
  // Built-in sections keep their shapes in `sections`; added sections keep
  // theirs in their own style. Both kinds must get their shape spans.
  const styled: [string, SiteDesign["sections"][string]][] = [
    ...Object.entries(design.sections),
    ...design.customSections.map(
      (section) =>
        [section.id, section.style] as [string, SiteDesign["sections"][string]],
    ),
  ];
  for (const [id, style] of styled) {
    const shapes = style.shapes ?? [];
    if (shapes.length === 0) continue;
    const section = doc.querySelector(`[data-cms-design-section="${id}"]`);
    if (!section) continue;
    for (const shape of shapes) {
      const el = doc.createElement("span");
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("data-design-shape", shape.id);
      section.append(el);
    }
  }
}

/**
 * Moves marked sections into the saved order, but only among siblings in the
 * same parent (sections in different wrappers cannot be swapped safely).
 * Each section's original place is remembered in `data-design-orig-index`
 * so cleanup can put the page back exactly as it was.
 */
function sortMarkedByParent(
  doc: Document,
  els: Element[],
  keyOf: (el: Element) => number,
) {
  const byParent = new Map<Element, Element[]>();
  for (const el of els) {
    const parent = el.parentElement;
    if (!parent) continue;
    const group = byParent.get(parent) ?? [];
    group.push(el);
    byParent.set(parent, group);
  }
  for (const [parent, group] of byParent) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => keyOf(a) - keyOf(b));
    if (sorted.every((el, i) => el === group[i])) continue;
    const placeholder = doc.createTextNode("");
    parent.insertBefore(placeholder, group[0]);
    for (const el of sorted) parent.insertBefore(el, placeholder);
    placeholder.remove();
  }
}

function reorderSections(doc: Document, design: SiteDesign) {
  if (!design.order || design.order.length < 2) return;
  const marked = Array.from(doc.querySelectorAll("[data-cms-design-section]"));
  if (marked.length < 2) return;
  const rank = new Map(design.order.map((id, i) => [id, i]));
  for (const el of marked) {
    const parent = el.parentElement;
    if (!parent) continue;
    const siblings = Array.from(parent.children);
    el.setAttribute("data-design-orig-index", String(siblings.indexOf(el)));
  }
  sortMarkedByParent(doc, marked, (el) => {
    const id = el.getAttribute("data-cms-design-section") ?? "";
    const orderIndex = rank.get(id);
    const original = Number(el.getAttribute("data-design-orig-index") ?? 0);
    return orderIndex !== undefined
      ? orderIndex
      : design.order.length + original;
  });
}

function restoreSectionOrder(doc: Document) {
  const marked = Array.from(doc.querySelectorAll("[data-design-orig-index]"));
  if (marked.length === 0) return;
  sortMarkedByParent(doc, marked, (el) =>
    Number(el.getAttribute("data-design-orig-index") ?? 0),
  );
  for (const el of marked) el.removeAttribute("data-design-orig-index");
}

export function applySiteDesign(
  doc: Document,
  design: SiteDesign,
  refs: SectionRef[],
  options: Options = {},
): () => void {
  cleanupSiteDesign(doc);

  const css = siteDesignCss(design);
  const style = doc.createElement("style");
  style.setAttribute("data-cms-design-style", "");
  style.textContent = `
    [data-cms-design-section]{position:relative;overflow-x:clip}
    [data-cms-design-section] > :not([data-design-shape]):not([aria-hidden="true"]){position:relative;z-index:1}
    [data-design-shape]{position:absolute;pointer-events:none;user-select:none}
    [data-cms-design-custom]{background:#fff;border-radius:1.5rem}
    [data-cms-design-custom] h2{margin-top:0}
    ${options.showBoundaries ? "[data-cms-design-section]{outline:1px dashed rgba(47,84,176,.45);outline-offset:3px}[data-cms-design-section]:hover{outline:2px solid rgba(47,84,176,.95);outline-offset:2px;cursor:pointer}" : ""}
    ${options.showBoundaries && options.selectedId ? `[data-cms-design-section="${options.selectedId}"]{outline:3px solid #f5c518!important;outline-offset:4px;background-color:rgba(245,197,24,.08)}` : ""}
    ${css}
    /* Locked heroes keep their own layout; colour, background, spacing and hiding still apply. */
    [data-cms-design-section][data-cms-design-lock]{display:block!important;width:auto!important;max-width:none!important;height:auto!important}
    /* After CMS rules: brand locks and navy bands keep intended light type. */
    /* Elements that set their own brand colour (gold accents, navy button text) are left alone. */
    [data-cms-design-lock] :is(h1,h2,h3,h4,h5,h6,p,a,button,span,li):not([class*="text-gold"]):not([class*="text-navy"]):not([class*="text-royal"]):not([class*="text-slate"]),
    .bg-navy :is(h1,h2,h3,h4,h5,h6,p):not([class*="text-gold"]):not([class*="text-navy"]):not([class*="text-royal"]):not([class*="text-slate"]){color:inherit!important}
  `;
  doc.head.append(style);

  const url = fontStylesheetUrl(design);
  let fontLink: HTMLLinkElement | null = null;
  if (url) {
    fontLink = doc.createElement("link");
    fontLink.setAttribute("data-cms-design-font", "");
    fontLink.rel = "stylesheet";
    fontLink.href = url;
    doc.head.append(fontLink);
  }

  markSections(doc, refs);
  addCustomSections(doc, design, refs);
  addShapes(doc, design);
  reorderSections(doc, design);

  // Editor-only hover label ("✎ Edit Hero Section") so it is obvious what
  // will be selected. Never added on the public website.
  let hoverLabel: HTMLDivElement | null = null;
  let onHover: ((event: MouseEvent) => void) | null = null;
  if (options.showBoundaries && doc.body) {
    const titles = new Map(refs.map((ref) => [ref.id, ref.title]));
    hoverLabel = doc.createElement("div");
    hoverLabel.setAttribute("data-cms-design-hover-label", "");
    hoverLabel.style.cssText =
      "position:fixed;z-index:9999;display:none;pointer-events:none;background:#1f2f7a;color:#fff;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;font-family:system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap";
    doc.body.append(hoverLabel);
    onHover = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const section = target?.closest?.(
        "[data-cms-design-section]",
      ) as HTMLElement | null;
      if (!hoverLabel) return;
      if (!section) {
        hoverLabel.style.display = "none";
        return;
      }
      const id = section.getAttribute("data-cms-design-section") ?? "";
      hoverLabel.textContent = `✎ Edit ${titles.get(id) ?? "section"}`;
      hoverLabel.style.display = "block";
      hoverLabel.style.left = `${event.clientX + 12}px`;
      hoverLabel.style.top = `${event.clientY + 14}px`;
    };
    doc.addEventListener("mousemove", onHover, true);
  }

  return () => {
    if (onHover) doc.removeEventListener("mousemove", onHover, true);
    hoverLabel?.remove();
    cleanupSiteDesign(doc);
  };
}

export function cleanupSiteDesign(doc: Document) {
  doc
    .querySelectorAll("[data-cms-design-hover-label]")
    .forEach((el) => el.remove());
  restoreSectionOrder(doc);
  doc
    .querySelectorAll("[data-cms-design-style], [data-cms-design-font]")
    .forEach((el) => el.remove());
  doc.querySelectorAll("[data-cms-design-custom]").forEach((el) => el.remove());
  doc.querySelectorAll("[data-design-shape]").forEach((el) => el.remove());
  doc
    .querySelectorAll("[data-cms-design-section]")
    .forEach((el) => el.removeAttribute("data-cms-design-section"));
}
