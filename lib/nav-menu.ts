import { campusContact, qualityManagement } from "@/lib/about";
import { sections, type Section } from "@/lib/site";

export type NavItem = { label: string; sub?: string; href: string };
export type NavGroup = { title?: string; href?: string; items: NavItem[] };

/** Top utility strip (desktop) + hamburger extras (mobile). */
export const utilityNavLinks = [
  { label: "Quality Management", href: qualityManagement },
  { label: "Linkages", href: "/linkages" },
  { label: "Community Development", href: "/community-development" },
  { label: "Careers", href: "/careers" },
  { label: "Contact Us", href: campusContact },
] as const;

/** Slim program index for navigation only — keeps full program copy out of the client bundle. */
const navProgramsBySchool: Record<
  string,
  Array<{ slug: string; title: string; text?: string }>
> = {
  "senior-high-school": [
    {
      slug: "abm",
      title: "ABM / BUEN",
      text: "Accountancy, Business and Management · Business and Entrepreneurship Cluster",
    },
    {
      slug: "stem",
      title: "STEM",
      text: "Science, Technology, Engineering, and Mathematics",
    },
    {
      slug: "humss",
      title: "HUMSS / ASSH",
      text: "Arts, Social Sciences and Humanities Cluster",
    },
  ],
  sabm: [
    { slug: "bs-management-accounting", title: "BS Management Accounting" },
    { slug: "bs-accountancy", title: "BS Accountancy" },
    {
      slug: "bs-business-administration",
      title: "BS Business Administration",
      text: "Major in Marketing Management",
    },
    { slug: "bs-tourism-management", title: "BS Tourism Management" },
  ],
  seas: [
    { slug: "ba-political-science", title: "AB Political Science" },
    { slug: "bs-communication", title: "AB Communication" },
    { slug: "bs-psychology", title: "BS Psychology" },
  ],
  satc: [
    { slug: "bs-architecture", title: "BS Architecture" },
    {
      slug: "bs-information-technology",
      title: "BS Information Technology",
      text: "Specialization in Mobile and Web Applications",
    },
    {
      slug: "bs-computer-science",
      title: "BS Computer Science",
      text: "Specialization in Artificial Intelligence",
    },
  ],
  engineering: [
    { slug: "bs-civil-engineering", title: "BS Civil Engineering" },
    { slug: "bs-computer-engineering", title: "BS Computer Engineering" },
  ],
  hospitality: [
    { slug: "doctor-of-dental-medicine", title: "Doctor of Dental Medicine" },
    { slug: "bs-medical-technology", title: "BS Medical Technology" },
  ],
  "office-of-the-academic-director": [
    { slug: "language-center", title: "Language Center" },
  ],
};

export const LANGUAGE_CENTER_URL =
  "https://www.facebook.com/people/NU-Clark-Language-Center/61578139199668/";

const order = ["academics", "admissions", "student-life", "about"] as const;

export const navSections = order
  .map((slug) => sections.find((s) => s.slug === slug))
  .filter((s): s is Section => Boolean(s));

export const extraNavLinks = [
  { label: "Research", href: "/research" },
  { label: "Alumni", href: "/alumni" },
  { label: "News", href: "/news" },
];

function programsOf(sectionSlug: string, pageSlug: string): NavItem[] {
  return (navProgramsBySchool[pageSlug] ?? []).map((p) => ({
    label: p.title,
    sub: p.text,
    href: `/${sectionSlug}/${pageSlug}/${p.slug}`,
  }));
}

function buildColumns(s: Section): NavGroup[][] {
  if (s.slug === "academics") {
    const groups: NavGroup[] = s.pages.map((p) => ({
      title: p.title,
      href: `/${s.slug}/${p.slug}`,
      items: programsOf(s.slug, p.slug),
    }));

    const cols: NavGroup[][] = [[], [], []];
    const sizes = [0, 0, 0];
    groups.forEach((g) => {
      const i = sizes.indexOf(Math.min(...sizes));
      cols[i].push(g);
      sizes[i] += g.items.length + 2;
    });
    return cols.filter((c) => c.length > 0);
  }

  const items: NavItem[] = s.pages.map((p) => ({
    label: p.title,
    href: `/${s.slug}/${p.slug}`,
  }));
  const half = Math.ceil(items.length / 2);
  return [
    [{ items: items.slice(0, half) }],
    [{ items: items.slice(half) }],
  ].filter((c) => c[0].items.length > 0);
}

export const columnsBySlug: Record<string, NavGroup[][]> = Object.fromEntries(
  navSections.map((s) => [s.slug, buildColumns(s)]),
);

/* -------------------------------------------------------------------------- */
/*  The menu staff can edit in /admin/menu                                     */
/* -------------------------------------------------------------------------- */

export type MenuLink = { label: string; href: string };
export type MenuEntry = { label: string; href: string; sub: string };
export type MenuGroupEdit = { title: string; href: string; items: MenuEntry[] };
export type MenuMain = { title: string; href: string; groups: MenuGroupEdit[] };
export type EditableMenu = {
  main: MenuMain[];
  extra: MenuLink[];
  utility: MenuLink[];
};

/** What the Navbar draws. */
export type ResolvedMenu = {
  main: { slug: string; title: string; href: string; columns: NavGroup[][] }[];
  extra: MenuLink[];
  utility: MenuLink[];
};

/** The menu written in this file. It is used until staff save their own. */
export const defaultMenu: ResolvedMenu = {
  main: navSections.map((s) => ({
    slug: s.slug,
    title: s.title,
    href: `/${s.slug}`,
    columns: columnsBySlug[s.slug],
  })),
  extra: extraNavLinks.map(({ label, href }) => ({ label, href })),
  utility: utilityNavLinks.map(({ label, href }) => ({ label, href })),
};

const toEntry = (i: NavItem): MenuEntry => ({
  label: i.label,
  href: i.href,
  sub: i.sub ?? "",
});

/** The same menu in the shape the editor shows. */
export function defaultEditableMenu(): EditableMenu {
  return {
    main: navSections.map((s) => {
      const flat = columnsBySlug[s.slug].flat();
      // groups with a heading go back to the order of the pages
      const order = s.pages.map((p) => `/${s.slug}/${p.slug}`);
      const titled = flat
        .filter((g) => g.title)
        .sort(
          (a, b) => order.indexOf(a.href ?? "") - order.indexOf(b.href ?? ""),
        );
      const plain = flat.filter((g) => !g.title).flatMap((g) => g.items);

      const groups: MenuGroupEdit[] = [];
      if (plain.length > 0) {
        groups.push({ title: "", href: "", items: plain.map(toEntry) });
      }
      titled.forEach((g) =>
        groups.push({
          title: g.title ?? "",
          href: g.href ?? "",
          items: g.items.map(toEntry),
        }),
      );
      return { title: s.title, href: `/${s.slug}`, groups };
    }),
    extra: extraNavLinks.map(({ label, href }) => ({ label, href })),
    utility: utilityNavLinks.map(({ label, href }) => ({ label, href })),
  };
}

function columnsFor(m: MenuMain): NavGroup[][] {
  const groups: NavGroup[] = m.groups
    .map((g) => ({
      title: g.title || undefined,
      href: g.title ? g.href || m.href : undefined,
      items: g.items
        .filter((i) => i.label && i.href)
        .map((i) => ({
          label: i.label,
          href: i.href,
          sub: i.sub || undefined,
        })),
    }))
    .filter((g) => g.title || g.items.length > 0);

  if (groups.length === 0) return [];

  // A plain list is split in two columns
  if (groups.every((g) => !g.title)) {
    const items = groups.flatMap((g) => g.items);
    const half = Math.ceil(items.length / 2);
    return [
      [{ items: items.slice(0, half) }],
      [{ items: items.slice(half) }],
    ].filter((c) => c[0].items.length > 0);
  }

  // Groups with headings are shared between up to three columns
  const cols: NavGroup[][] = [[], [], []];
  const sizes = [0, 0, 0];
  groups.forEach((g) => {
    const i = sizes.indexOf(Math.min(...sizes));
    cols[i].push(g);
    sizes[i] += g.items.length + 2;
  });
  return cols.filter((c) => c.length > 0);
}

/** Turns the saved menu into what the Navbar draws. */
export function resolveMenu(menu: EditableMenu): ResolvedMenu {
  return {
    main: menu.main
      .filter((m) => m.title && m.href)
      .map((m, i) => ({
        slug: `item-${i}`,
        title: m.title,
        href: m.href,
        columns: columnsFor(m),
      })),
    extra: menu.extra.filter((l) => l.label && l.href),
    utility: menu.utility.filter((l) => l.label && l.href),
  };
}
