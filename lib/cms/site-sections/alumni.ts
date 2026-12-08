import type { SiteSection } from "@/lib/cms/site-schema";
import { alumni, alumniInfo } from "@/lib/alumni";

export type AlumniIntro = {
  subtitle: string;
  kicker: string;
  heading: string;
  paragraphs: string[];
  points: { title: string; text: string }[];
  featureLabel: string;
  emptyTitle: string;
  emptyText: string;
  nominateLabel: string;
};

export type AlumniDirectory = {
  alumni: {
    slug: string;
    name: string;
    program: string;
    batch: string;
    status: string;
    jobClassification: string;
    company: string;
    photo: string;
    linkedin: string;
  }[];
};

export const alumniSections: SiteSection[] = [
  {
    id: "alumni-intro",
    page: "Alumni",
    title: "Page text",
    help: "The text at the top of the Alumni page and the message shown while the directory is empty.",
    path: "/alumni",
    fields: [
      { id: "subtitle", label: "Text under the page title", type: "text", max: 200 },
      { id: "kicker", label: "Small label", type: "text", max: 60 },
      { id: "heading", label: "Heading", type: "text", max: 120 },
      {
        id: "paragraphs",
        label: "Paragraphs",
        type: "lines",
        help: "One paragraph per line.",
      },
      {
        id: "points",
        label: "Three short points on the right",
        type: "list",
        itemLabel: "Point",
        maxItems: 6,
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "Text", type: "textarea" },
        ],
      },
      { id: "featureLabel", label: "Link: want to be featured", type: "text", max: 80 },
      { id: "emptyTitle", label: "Empty directory: heading", type: "text", max: 80 },
      { id: "emptyText", label: "Empty directory: text", type: "textarea", max: 300 },
      { id: "nominateLabel", label: "Empty directory: link text", type: "text", max: 60 },
    ],
    defaults: {
      subtitle: "Once a Nationalian, always a Nationalian.",
      kicker: alumniInfo.kicker,
      heading: alumniInfo.heading,
      paragraphs: alumniInfo.paragraphs,
      points: alumniInfo.points,
      featureLabel: "Want to be featured? Contact us",
      emptyTitle: "Graduates are being added",
      emptyText:
        "Nationalians who agree to be listed will appear here with photos, batch, and where they are now.",
      nominateLabel: "Nominate an alumnus",
    } satisfies AlumniIntro,
  },
  {
    id: "alumni-directory",
    page: "Alumni",
    title: "Alumni directory",
    help: "Everything saved here is PUBLIC. Only add graduates who agreed to be shown, and NEVER type an address, email, phone number, birthday, nationality, civil status or sex.",
    path: "/alumni",
    fields: [
      {
        id: "alumni",
        label: "Graduates",
        type: "list",
        itemLabel: "Graduate",
        maxItems: 300,
        fields: [
          { id: "name", label: "Full name", type: "text" },
          {
            id: "program",
            label: "Program code",
            type: "text",
            help: "The web name of the program, for example bs-information-technology. You can see the names in the address of a program page. If it does not match a program, the graduate will not appear.",
          },
          { id: "batch", label: "Year graduated", type: "text" },
          { id: "status", label: "Status (for example Employed)", type: "text" },
          { id: "jobClassification", label: "Job", type: "text" },
          { id: "company", label: "Company or school", type: "text" },
          { id: "photo", label: "Photo (optional)", type: "image" },
          { id: "linkedin", label: "LinkedIn address (optional)", type: "url" },
          {
            id: "slug",
            label: "Link name (leave empty for new people)",
            type: "text",
          },
        ],
      },
    ],
    defaults: {
      alumni: alumni.map((a) => ({
        slug: a.slug,
        name: a.name,
        program: a.program,
        batch: a.batch ?? "",
        status: a.status ?? "",
        jobClassification: a.jobClassification ?? "",
        company: a.company ?? "",
        photo: a.photo ?? "",
        linkedin: a.linkedin ?? "",
      })),
    } satisfies AlumniDirectory,
  },
];
