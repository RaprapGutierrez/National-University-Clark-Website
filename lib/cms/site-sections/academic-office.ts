import type { SiteSection } from "@/lib/cms/site-schema";

export type AcademicOffice = {
  kicker: string;
  heading: string;
  paragraphs: string[];
  directorName: string;
  directorTitle: string;
  directorPhoto: string;
  message: string[];
  points: { title: string; text: string }[];
  emptyText: string;
};

export const academicOfficeSections: SiteSection[] = [
  {
    id: "academic-office",
    page: "Academics",
    title: "Office of the Academic Director",
    help: "The text on the Office of the Academic Director page. Leave a box empty and it will not show on the website.",
    path: "/academics/office-of-the-academic-director",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 60 },
      { id: "heading", label: "Heading", type: "text", max: 120 },
      {
        id: "paragraphs",
        label: "About the office (paragraphs)",
        type: "lines",
        help: "One paragraph per line.",
      },
      {
        id: "directorName",
        label: "Academic Director: name",
        type: "text",
        max: 120,
      },
      {
        id: "directorTitle",
        label: "Academic Director: title",
        type: "text",
        max: 120,
      },
      {
        id: "directorPhoto",
        label: "Academic Director: photo (optional)",
        type: "url",
        help: "The photo address, for example /campus.jpg or one copied from the media library.",
      },
      {
        id: "message",
        label: "Message from the Academic Director",
        type: "lines",
        help: "One paragraph per line.",
      },
      {
        id: "points",
        label: "What the office does",
        type: "list",
        itemLabel: "Point",
        maxItems: 12,
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "Text", type: "textarea" },
        ],
      },
      {
        id: "emptyText",
        label: "Text shown when nothing is filled in yet",
        type: "textarea",
        max: 300,
      },
    ],
    defaults: {
      kicker: "Academics",
      heading: "Office of the Academic Director",
      paragraphs: [],
      directorName: "",
      directorTitle: "",
      directorPhoto: "",
      message: [],
      points: [],
      emptyText: "Information about this office will be posted soon.",
    } satisfies AcademicOffice,
  },
];
