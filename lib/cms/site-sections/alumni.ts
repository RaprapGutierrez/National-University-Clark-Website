import type { SiteSection } from "@/lib/cms/site-schema";
import { alumni, alumniInfo } from "@/lib/alumni";

export type AlumniText = {
  bannerSubtitle: string;
  kicker: string;
  heading: string;
  paragraphs: string[];
  points: { title: string; text: string }[];
  featureLinkLabel: string;
  emptyTitle: string;
  emptyText: string;
  nominateLabel: string;
};

export type AlumniPeople = {
  people: {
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
    id: "alumni-text",
    page: "Alumni",
    title: "Alumni page text",
    help: "The text at the top of the Alumni page and the message shown while the directory is empty.",
    path: "/alumni",
    fields: [
      { id: "bannerSubtitle", label: "Text under the page title", type: "text", max: 200 },
      { id: "kicker", label: "Small label", type: "text", max: 60 },
      { id: "heading", label: "Heading", type: "text", max: 120 },
      { id: "paragraphs", label: "Introduction", type: "lines", help: "One paragraph per line." },
      {
        id: "points",
        label: "Numbered points (right side)",
        type: "list",
        itemLabel: "Point",
        maxItems: 6,
        help: "Numbers 01, 02, 03 are added automatically.",
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "Short description", type: "textarea" },
        ],
      },
      { id: "featureLinkLabel", label: "Link under the introduction", type: "text", max: 80 },
      { id: "emptyTitle", label: "Empty directory: title", type: "text", max: 80 },
      { id: "emptyText", label: "Empty directory: text", type: "textarea", max: 300 },
      { id: "nominateLabel", label: "Empty directory: link text", type: "text", max: 60 },
    ],
    defaults: {
      bannerSubtitle: "Once a Nationalian, always a Nationalian.",
      kicker: alumniInfo.kicker,
      heading: alumniInfo.heading,
      paragraphs: alumniInfo.paragraphs,
      points: alumniInfo.points.map((p) => ({ title: p.title, text: p.text })),
      featureLinkLabel: "Want to be featured? Contact us",
      emptyTitle: "Graduates are being added",
      emptyText:
        "Nationalians who agree to be listed will appear here with photos, batch, and where they are now.",
      nominateLabel: "Nominate an alumnus",
    } satisfies AlumniText,
  },
  {
    id: "alumni-people",
    page: "Alumni",
    title: "Alumni directory",
    help: "The graduates shown on the Alumni page, grouped by school and program. Only add people who agreed to be shown. Never type an address, email, phone number, birth date or other private details.",
    path: "/alumni",
    fields: [
      {
        id: "people",
        label: "Alumni",
        type: "list",
        itemLabel: "Alumnus",
        maxItems: 300,
        help: "Use the arrows to change the order. To remove someone, press Remove and then Save.",
        fields: [
          { id: "name", label: "Full name", type: "text" },
          {
            id: "program",
            label: "Program",
            type: "text",
            help: "Use the program's web address name, for example bs-information-technology (the last part of /academics/satc/bs-information-technology). The full program title also works.",
          },
          { id: "batch", label: "Year graduated", type: "text" },
          { id: "status", label: "Status (for example Employed)", type: "text" },
          { id: "jobClassification", label: "Job or position", type: "text" },
          { id: "company", label: "Company or school", type: "text" },
          { id: "photo", label: "Photo (optional)", type: "image" },
          { id: "linkedin", label: "LinkedIn address (optional)", type: "url" },
        ],
      },
    ],
    defaults: {
      people: alumni.map((a) => ({
        name: a.name,
        program: a.program,
        batch: a.batch ?? "",
        status: a.status ?? "",
        jobClassification: a.jobClassification ?? "",
        company: a.company ?? "",
        photo: a.photo ?? "",
        linkedin: a.linkedin ?? "",
      })),
    } satisfies AlumniPeople,
  },
];
