import type { SiteSection } from "@/lib/cms/site-schema";
import { linkLines } from "@/lib/cms/research-text";
import {
  RESEARCH_EMAIL,
  RESEARCH_OFFICE_FACEBOOK_URL,
  researchers,
} from "@/lib/research";

export type ResearchOffice = {
  subtitle: string;
  facebookUrl: string;
  email: string;
  collaborateTitle: string;
  collaborateText: string;
};

export type ResearchResearchers = {
  researchers: {
    slug: string;
    name: string;
    title: string;
    department: string;
    school: string;
    bio: string;
    photo: string;
    links: string[];
  }[];
};

export const researchSections: SiteSection[] = [
  {
    id: "research-office",
    page: "Research",
    title: "Research Office",
    help: "The text under the page title, the contact details, and the blue Research Office box at the bottom.",
    path: "/research",
    fields: [
      { id: "subtitle", label: "Text under the page title", type: "text", max: 200 },
      { id: "collaborateTitle", label: "Bottom box: heading", type: "text", max: 80 },
      { id: "collaborateText", label: "Bottom box: text", type: "textarea", max: 300 },
      { id: "email", label: "Research Office email", type: "text", max: 120 },
      { id: "facebookUrl", label: "Research Office Facebook page", type: "url" },
    ],
    defaults: {
      subtitle: "Research Office updates and the people behind the work.",
      collaborateTitle: "Research Office",
      collaborateText:
        "Trainings, colloquia, conference support, and faculty research coordination.",
      email: RESEARCH_EMAIL,
      facebookUrl: RESEARCH_OFFICE_FACEBOOK_URL,
    } satisfies ResearchOffice,
  },
  {
    id: "research-researchers",
    page: "Research",
    title: "Researchers",
    help: "The list of faculty researchers. They are grouped by school on the page.",
    path: "/research",
    fields: [
      {
        id: "researchers",
        label: "Researchers",
        type: "list",
        itemLabel: "Researcher",
        maxItems: 80,
        fields: [
          { id: "name", label: "Name (with titles, for example PhD, LPT)", type: "text" },
          { id: "title", label: "Position", type: "text" },
          { id: "department", label: "Department", type: "text" },
          {
            id: "school",
            label: "School code",
            type: "text",
            help: "One of: senior-high-school, sabm, seas, satc, engineering, hospitality. Leave empty to list under Other faculty.",
          },
          { id: "bio", label: "About their work (one or two sentences)", type: "textarea" },
          { id: "photo", label: "Photo (optional)", type: "image" },
          {
            id: "links",
            label: "Links (optional)",
            type: "lines",
            help: "One per line, like: Google Scholar | https://scholar.google.com/...",
          },
          {
            id: "slug",
            label: "Link name (leave as it is; empty for new people)",
            type: "text",
            help: "Used for links like /research#name.",
          },
        ],
      },
    ],
    defaults: {
      researchers: researchers.map((r) => ({
        slug: r.slug,
        name: r.name,
        title: r.title ?? "",
        department: r.department ?? "",
        school: r.school ?? "",
        bio: r.bio ?? "",
        photo: r.photo ?? "",
        links: linkLines(r.links),
      })),
    } satisfies ResearchResearchers,
  },
];
