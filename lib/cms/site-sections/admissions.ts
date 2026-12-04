import type { SiteSection } from "@/lib/cms/site-schema";
import {
  ENROLLMENT_NOTE,
  otherDiscounts,
  requirementGroups,
  requirementTips,
  steps,
} from "@/lib/admissions";
import {
  SCHOLARSHIP_NOTICE,
  applySteps,
  documents,
  documentsNote,
  importantNote,
  intro,
  otherInfo,
  programs,
  reminders,
  uaeb,
} from "@/lib/scholarships";
import {
  APPLY_LOGIN_URL,
  APPLY_URL,
  BILLS_LOGIN_URL,
  BILLS_REGISTER_URL,
  NUIS_LOGIN_URL,
} from "@/lib/site";

export type AdmissionsGeneral = { enrollmentNote: string };

export type AdmissionsSteps = { steps: { title: string; text: string }[] };

export type AdmissionsRequirements = {
  groups: { level: string; title: string; blurb: string; items: string[] }[];
  tips: { title: string; text: string }[];
};

export type AdmissionsPortals = {
  cards: {
    title: string;
    subtitle: string;
    body: string;
    note: string;
    iconSrc: string;
    btn1Label: string;
    btn1Href: string;
    btn2Label: string;
    btn2Href: string;
  }[];
};

export type ScholarshipIntro = {
  notice: string;
  title: string;
  lead: string;
  body: string[];
  importantNote: string;
};

export type ScholarshipPrograms = {
  programs: {
    label: string;
    name: string;
    eligibility: string;
    benefits: string[];
    note: string;
    imageSrc: string;
    imageAlt: string;
  }[];
};

export type ScholarshipApply = {
  steps: { date: string; title: string; text: string }[];
  documents: string[];
  documentsNote: string;
  reminders: { title: string; text: string }[];
  otherInfo: string[];
};

export type ScholarshipUaeb = {
  title: string;
  dates: string;
  intro: string[];
  eligibility: string[];
  requirements: string[];
  letterText: string;
  letterInclude: string[];
};

export type ScholarshipDiscounts = {
  discounts: { name: string; id: string }[];
};

export const admissionsSections: SiteSection[] = [
  {
    id: "admissions-general",
    page: "Admissions",
    title: "Enrollment notice",
    help: "The line that appears under the Admissions menu, for example which term is open. Clear the box and save to hide it.",
    path: "/admissions",
    fields: [
      {
        id: "enrollmentNote",
        label: "Notice",
        type: "text",
        max: 200,
        allowEmpty: true,
        help: "Leave empty to show no notice.",
      },
    ],
    defaults: { enrollmentNote: ENROLLMENT_NOTE } satisfies AdmissionsGeneral,
  },
  {
    id: "admissions-steps",
    page: "Admissions",
    title: "How to enroll (steps)",
    help: "The steps shown on the Admissions page and on Apply Now.",
    path: "/admissions",
    fields: [
      {
        id: "steps",
        label: "Steps",
        type: "list",
        itemLabel: "Step",
        maxItems: 12,
        help: "Numbers are added automatically. On the Apply Now page, the link to the requirements stays on the third step.",
        fields: [
          { id: "title", label: "Step title", type: "text" },
          { id: "text", label: "What the student does", type: "textarea" },
        ],
      },
    ],
    defaults: { steps } satisfies AdmissionsSteps,
  },
  {
    id: "admissions-requirements",
    page: "Admissions",
    title: "Requirements",
    help: "The document lists for each type of applicant, and the quick tips.",
    path: "/admissions/requirements",
    fields: [
      {
        id: "groups",
        label: "Applicant types",
        type: "list",
        itemLabel: "Applicant type",
        maxItems: 10,
        fields: [
          { id: "title", label: "Name (for example Transferee)", type: "text" },
          { id: "level", label: "Level (for example College)", type: "text" },
          { id: "blurb", label: "Short description", type: "textarea" },
          {
            id: "items",
            label: "Documents",
            type: "lines",
            help: "One document per line.",
          },
        ],
      },
      {
        id: "tips",
        label: "Quick tips",
        type: "list",
        itemLabel: "Tip",
        maxItems: 8,
        fields: [
          { id: "title", label: "Tip title", type: "text" },
          { id: "text", label: "Tip", type: "textarea" },
        ],
      },
    ],
    defaults: {
      groups: requirementGroups,
      tips: requirementTips,
    } satisfies AdmissionsRequirements,
  },
  {
    id: "admissions-portals",
    page: "Admissions",
    title: "Portal cards (NU Quest, NUIS, NU Bills)",
    help: "The three cards on the home page and on Admissions. Each card can have up to two buttons.",
    path: "/admissions",
    fields: [
      {
        id: "cards",
        label: "Cards",
        type: "list",
        itemLabel: "Card",
        maxItems: 6,
        fields: [
          { id: "title", label: "Name", type: "text" },
          { id: "subtitle", label: "Tagline", type: "text" },
          { id: "body", label: "Description", type: "textarea" },
          { id: "note", label: "Small note at the bottom", type: "text" },
          { id: "iconSrc", label: "Icon", type: "image" },
          { id: "btn1Label", label: "Blue button: text", type: "text" },
          { id: "btn1Href", label: "Blue button: link", type: "url" },
          { id: "btn2Label", label: "Gold button: text (optional)", type: "text" },
          { id: "btn2Href", label: "Gold button: link (optional)", type: "url" },
        ],
      },
    ],
    defaults: {
      cards: [
        {
          title: "NU Quest",
          subtitle: "Your NU Journey Starts Here",
          body: "Start your NU journey with ease by applying for university admission.",
          note: "For NU Admission Applicants use only.",
          iconSrc: "/portals/nu-quest.png",
          btn1Label: "Login",
          btn1Href: APPLY_LOGIN_URL,
          btn2Label: "Register",
          btn2Href: APPLY_URL,
        },
        {
          title: "NUIS",
          subtitle: "Central Access to NU Services",
          body: "Your all-in-one platform for academic services accessible anytime, anywhere.",
          note: "For Nationalians use only.",
          iconSrc: "/portals/nuis.png",
          btn1Label: "Login",
          btn1Href: NUIS_LOGIN_URL,
          btn2Label: "",
          btn2Href: "",
        },
        {
          title: "NU Bills",
          subtitle: "Seamless and Secure Payments",
          body: "Pay tuition and other fees quickly and securely with our online payment facility.",
          note: "Intended for Nationalians. Register for guests.",
          iconSrc: "/portals/nu-bills.png",
          btn1Label: "Login",
          btn1Href: BILLS_LOGIN_URL,
          btn2Label: "Register",
          btn2Href: BILLS_REGISTER_URL,
        },
      ],
    } satisfies AdmissionsPortals,
  },
  {
    id: "scholarship-intro",
    page: "Scholarships",
    title: "Opening text and notice",
    help: "The notice at the top of the Scholarships page, the title and introduction, and the important note at the end.",
    path: "/admissions/scholarships",
    fields: [
      {
        id: "notice",
        label: "Notice at the top",
        type: "textarea",
        max: 300,
        allowEmpty: true,
        help: "For example when applications open or close. Leave empty to show no notice.",
      },
      { id: "title", label: "Title", type: "text", max: 140 },
      { id: "lead", label: "Who it is for", type: "text", max: 140 },
      { id: "body", label: "Introduction", type: "lines", help: "One paragraph per line." },
      { id: "importantNote", label: "Important note", type: "textarea", max: 400 },
    ],
    defaults: {
      notice: SCHOLARSHIP_NOTICE,
      title: intro.title,
      lead: intro.lead,
      body: intro.body,
      importantNote,
    } satisfies ScholarshipIntro,
  },
  {
    id: "scholarship-programs",
    page: "Scholarships",
    title: "Scholarship programs",
    help: "Gold, Blue, White, Nationalian and any new scholarship.",
    path: "/admissions/scholarships",
    fields: [
      {
        id: "programs",
        label: "Scholarships",
        type: "list",
        itemLabel: "Scholarship",
        maxItems: 12,
        fields: [
          { id: "name", label: "Name", type: "text" },
          { id: "label", label: "Short label (for example Gold Scholar)", type: "text" },
          { id: "eligibility", label: "Who can apply", type: "textarea" },
          { id: "benefits", label: "Benefits", type: "lines", help: "One benefit per line." },
          { id: "note", label: "Note", type: "textarea" },
          { id: "imageSrc", label: "Picture", type: "image" },
          { id: "imageAlt", label: "Short description of the picture", type: "text" },
        ],
      },
    ],
    defaults: {
      programs: programs.map((p) => ({
        label: p.label,
        name: p.name,
        eligibility: p.eligibility,
        benefits: p.benefits,
        note: p.note,
        imageSrc: p.image.src,
        imageAlt: p.image.alt,
      })),
    } satisfies ScholarshipPrograms,
  },
  {
    id: "scholarship-apply",
    page: "Scholarships",
    title: "How to apply and requirements",
    help: "The application steps, required documents, reminders and other information.",
    path: "/admissions/scholarships",
    fields: [
      {
        id: "steps",
        label: "Application steps",
        type: "list",
        itemLabel: "Step",
        maxItems: 8,
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "date", label: "Date", type: "text" },
          { id: "text", label: "What the student does", type: "textarea" },
        ],
      },
      {
        id: "documents",
        label: "Required documents",
        type: "lines",
        help: "One document per line.",
      },
      { id: "documentsNote", label: "Note under the documents", type: "textarea", max: 400 },
      {
        id: "reminders",
        label: "Reminders",
        type: "list",
        itemLabel: "Reminder",
        maxItems: 8,
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "Reminder", type: "textarea" },
        ],
      },
      {
        id: "otherInfo",
        label: "Other information",
        type: "lines",
        help: "One point per line.",
      },
    ],
    defaults: {
      steps: applySteps,
      documents,
      documentsNote,
      reminders,
      otherInfo,
    } satisfies ScholarshipApply,
  },
  {
    id: "scholarship-uaeb",
    page: "Scholarships",
    title: "UAEB scholarship",
    help: "The University Academic Excellence Benefit scholarship from SDAO.",
    path: "/admissions/scholarships",
    fields: [
      { id: "title", label: "Title", type: "text", max: 160 },
      { id: "dates", label: "Dates", type: "text", max: 160 },
      { id: "intro", label: "Introduction", type: "lines", help: "One paragraph per line." },
      { id: "eligibility", label: "Who can apply", type: "lines", help: "One point per line." },
      { id: "requirements", label: "Requirements", type: "lines", help: "One requirement per line." },
      { id: "letterText", label: "Recommendation letter: explanation", type: "textarea", max: 500 },
      {
        id: "letterInclude",
        label: "Recommendation letter: what it must include",
        type: "lines",
        help: "One point per line.",
      },
    ],
    defaults: {
      title: uaeb.title,
      dates: uaeb.dates,
      intro: uaeb.intro,
      eligibility: uaeb.eligibility,
      requirements: uaeb.requirements,
      letterText: uaeb.letter.text,
      letterInclude: uaeb.letter.include,
    } satisfies ScholarshipUaeb,
  },
  {
    id: "scholarship-discounts",
    page: "Scholarships",
    title: "Other tuition discounts",
    help: "The list of discounts at the bottom of the Scholarships page.",
    path: "/admissions/scholarships",
    fields: [
      {
        id: "discounts",
        label: "Discounts",
        type: "list",
        itemLabel: "Discount",
        maxItems: 30,
        help: "The number is the id of the discount on the National University website.",
        fields: [
          { id: "name", label: "Name", type: "text" },
          { id: "id", label: "Number (id)", type: "text" },
        ],
      },
    ],
    defaults: {
      discounts: otherDiscounts.map((d) => ({ name: d.name, id: String(d.id) })),
    } satisfies ScholarshipDiscounts,
  },
];
