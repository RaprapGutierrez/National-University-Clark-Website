/** Small helpers shared by pages that read lists of lines from the CMS. */

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function safeLink(href: string) {
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(href);
}

/**
 * Turns lines like "Google Scholar | https://scholar.google.com/..."
 * into { label, href }. Lines without a safe link are skipped.
 */
export function parseLinkLines(lines: string[] | undefined) {
  const out: { label: string; href: string }[] = [];
  for (const line of lines ?? []) {
    const [label, ...rest] = line.split("|");
    const href = rest.join("|").trim();
    if (label.trim() && safeLink(href)) {
      out.push({ label: label.trim(), href });
    }
  }
  return out;
}

export function linkLines(links: { label: string; href: string }[] | undefined) {
  return (links ?? []).map((l) => `${l.label} | ${l.href}`);
}
