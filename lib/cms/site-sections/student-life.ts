import type { SiteSection } from "@/lib/cms/site-schema";
import { organizationsIntro } from "@/lib/organizations";
import { OFFICE_HOURS, quickLinks, servicesIntro } from "@/lib/services";
import { sections } from "@/lib/site";

export type StudentLifeIntro = {
  bannerSubtitle: string;
  badge: string;
  heading: string;
  text: string;
  primaryLabel: string;
  secondaryLabel: string;
};

export type StudentLifePathways = {
  kicker: string;
  title: string;
  text: string;
  orgTitle: string;
  orgText: string;
  orgCta: string;
  sportsTitle: string;
  sportsText: string;
  sportsCta: string;
  eventsTitle: string;
  eventsText: string;
  eventsCta: string;
  servicesTitle: string;
  servicesText: string;
  servicesCta: string;
};

export type StudentLifeMoments = {
  kicker: string;
  title: string;
  text: string;
  photos: { src: string; alt: string }[];
};

export type StudentLifeCta = {
  kicker: string;
  heading: string;
  text: string;
  primaryLabel: string;
  secondaryLabel: string;
};

export type StudentEvents = {
  bannerSubtitle: string;
  featuredTitle: string;
  featuredText: string;
  paskoDates: string;
  paskoTitle: string;
  paskoText: string;
  paskoDays: { day: string; items: string[] }[];
  highlightsTitle: string;
  highlightsText: string;
};

export type StudentOrganizations = {
  bannerSubtitle: string;
  kicker: string;
  heading: string;
  lead: string;
  howToJoin: string;
  countLabel: string;
  ctaTitle: string;
  ctaText: string;
};

export type StudentServices = {
  bannerSubtitle: string;
  hoursLabel: string;
  title: string;
  hoursText: string;
  links: { label: string; href: string }[];
};

export const studentLifeSections: SiteSection[] = [
  {
    id: "student-life-intro",
    page: "Student Life",
    title: "Opening section",
    help: "The text under the page title and the white box with the big group photo.",
    path: "/student-life",
    fields: [
      { id: "bannerSubtitle", label: "Text under the page title", type: "textarea", max: 300 },
      { id: "badge", label: "Small label above the heading", type: "text", max: 60 },
      { id: "heading", label: "Heading", type: "text", max: 120 },
      { id: "text", label: "Paragraph", type: "textarea", max: 300 },
      { id: "primaryLabel", label: "Yellow button: text", type: "text", max: 40 },
      { id: "secondaryLabel", label: "Outline button: text", type: "text", max: 40 },
    ],
    defaults: {
      bannerSubtitle:
        sections.find((s) => s.slug === "student-life")?.intro ??
        "Life at NU Clark goes beyond the classroom.",
      badge: "Beyond the classroom",
      heading: "Where Nationalians lead, compete, and belong",
      text: "Organizations, athletics, campus events, and student services — four ways into life at NU Clark.",
      primaryLabel: "Explore campus life",
      secondaryLabel: "Browse organizations",
    } satisfies StudentLifeIntro,
  },
  {
    id: "student-life-pathways",
    page: "Student Life",
    title: "Four ways in (the 4 cards)",
    help: "The heading and the four colorful cards. The picture and the page each card opens stay the same.",
    path: "/student-life",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "title", label: "Heading", type: "text", max: 80 },
      { id: "text", label: "Text under the heading", type: "textarea", max: 300 },
      { id: "orgTitle", label: "Organizations card: title", type: "text", max: 60 },
      { id: "orgText", label: "Organizations card: text", type: "textarea", max: 300 },
      { id: "orgCta", label: "Organizations card: link text", type: "text", max: 40 },
      { id: "sportsTitle", label: "Sports card: title", type: "text", max: 60 },
      { id: "sportsText", label: "Sports card: text", type: "textarea", max: 300 },
      { id: "sportsCta", label: "Sports card: link text", type: "text", max: 40 },
      { id: "eventsTitle", label: "Events card: title", type: "text", max: 60 },
      { id: "eventsText", label: "Events card: text", type: "textarea", max: 300 },
      { id: "eventsCta", label: "Events card: link text", type: "text", max: 40 },
      { id: "servicesTitle", label: "Services card: title", type: "text", max: 60 },
      { id: "servicesText", label: "Services card: text", type: "textarea", max: 300 },
      { id: "servicesCta", label: "Services card: link text", type: "text", max: 40 },
    ],
    defaults: {
      kicker: "Campus life",
      title: "Four ways in",
      text: "Pick a path — lead in an org, compete in sports, join events, or get support from campus services.",
      orgTitle: "Organizations",
      orgText:
        "Councils, academic societies, campus media, and interest groups — find where you lead and belong.",
      orgCta: "Browse organizations",
      sportsTitle: "Sports",
      sportsText:
        "Friendship games, varsity pathways, and campus athletics with Bulldogs pride.",
      sportsCta: "See sports",
      eventsTitle: "Events",
      eventsText:
        "Assemblies, workshops, Christmas on campus, and the calendar that brings Nationalians together.",
      eventsCta: "View events",
      servicesTitle: "Services",
      servicesText:
        "Guidance, registrar, clinic, ITSO, SDAO, and the desks that support you through graduation.",
      servicesCta: "Find services",
    } satisfies StudentLifePathways,
  },
  {
    id: "student-life-moments",
    page: "Student Life",
    title: "Campus moments (photo gallery)",
    help: "The heading and the photos in the gallery.",
    path: "/student-life",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "title", label: "Heading", type: "text", max: 80 },
      { id: "text", label: "Text under the heading", type: "textarea", max: 300 },
      {
        id: "photos",
        label: "Photos",
        type: "list",
        itemLabel: "Photo",
        maxItems: 12,
        help: "Use the arrows to change the order.",
        fields: [
          { id: "src", label: "Photo", type: "image" },
          { id: "alt", label: "Short description of the photo", type: "text" },
        ],
      },
    ],
    defaults: {
      kicker: "Gallery",
      title: "Campus moments",
      text: "Everyday Nationalian life at Clark.",
      photos: [
        { src: "/student-3.jpg", alt: "Students collaborating at NU Clark" },
        { src: "/student-4.jpg", alt: "Campus life at NU Clark" },
        { src: "/carousel-img-3.jpg", alt: "Nationalians at a campus gathering" },
        { src: "/carousel-img-4.jpg", alt: "Students at NU Clark" },
      ],
    } satisfies StudentLifeMoments,
  },
  {
    id: "student-life-cta",
    page: "Student Life",
    title: "Bottom call to action",
    help: "The blue box at the bottom of the Student Life page.",
    path: "/student-life",
    fields: [
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "heading", label: "Heading", type: "text", max: 80 },
      { id: "text", label: "Paragraph", type: "textarea", max: 300 },
      { id: "primaryLabel", label: "Yellow button: text", type: "text", max: 40 },
      { id: "secondaryLabel", label: "Outline button: text", type: "text", max: 40 },
    ],
    defaults: {
      kicker: "New to campus?",
      heading: "Find your place at NU Clark",
      text: "Start with organizations and services, then check the events calendar.",
      primaryLabel: "Explore orgs",
      secondaryLabel: "Events",
    } satisfies StudentLifeCta,
  },
  {
    id: "student-events",
    page: "Student Life: Events",
    title: "Events page text",
    help: "The headings and the Paskung KabaleNU day-by-day plan. The event posts themselves are managed in the Content section.",
    path: "/student-life/events",
    fields: [
      { id: "bannerSubtitle", label: "Text under the page title", type: "textarea", max: 300 },
      { id: "featuredTitle", label: "Featured event: heading", type: "text", max: 80 },
      { id: "featuredText", label: "Featured event: text", type: "text", max: 200 },
      {
        id: "paskoDates",
        label: "Paskung KabaleNU: dates",
        type: "text",
        max: 60,
        help: "For example December 1–4, 2026.",
      },
      { id: "paskoTitle", label: "Paskung KabaleNU: heading", type: "text", max: 80 },
      { id: "paskoText", label: "Paskung KabaleNU: paragraph", type: "textarea", max: 300 },
      {
        id: "paskoDays",
        label: "Paskung KabaleNU: plan",
        type: "list",
        itemLabel: "Day",
        maxItems: 10,
        help: "The section only shows when there are Paskung KabaleNU events.",
        fields: [
          { id: "day", label: "Day (for example Dec 1)", type: "text" },
          { id: "items", label: "Activities", type: "lines", help: "One activity per line." },
        ],
      },
      { id: "highlightsTitle", label: "Past events: heading", type: "text", max: 80 },
      { id: "highlightsText", label: "Past events: text", type: "text", max: 200 },
    ],
    defaults: {
      bannerSubtitle:
        "Workshops, assemblies, Christmas on campus, and moments that bring Nationalians together.",
      featuredTitle: "Featured event",
      featuredText: "Don't miss what's on campus right now.",
      paskoDates: "December 1–4, 2026",
      paskoTitle: "Paskung KabaleNU 2026",
      paskoText:
        "Four days of contests, games, and Christmas cheer. Here is the plan at a glance.",
      paskoDays: [
        {
          day: "Dec 1",
          items: ["Parol Making Contest", "Bibingka Fest", "PAWSkung Tiangge"],
        },
        { day: "Dec 2", items: ["12 Days of Christmas Hunt", "PAWSkung Tiangge"] },
        { day: "Dec 3", items: ["PAWSkung Tiangge"] },
        { day: "Dec 4", items: ["Paskong All-Out", "PAWSkung Tiangge"] },
      ],
      highlightsTitle: "Highlights & look-backs",
      highlightsText: "Recent ceremonies, assemblies, and celebrations at NU Clark.",
    } satisfies StudentEvents,
  },
  {
    id: "student-organizations",
    page: "Student Life: Organizations",
    title: "Organizations page text",
    help: "The opening text and the box at the bottom. The list of organizations stays in the code for now.",
    path: "/student-life/organizations",
    fields: [
      { id: "bannerSubtitle", label: "Text under the page title", type: "textarea", max: 300 },
      { id: "kicker", label: "Small label", type: "text", max: 40 },
      { id: "heading", label: "Heading", type: "text", max: 120 },
      { id: "lead", label: "Introduction", type: "textarea", max: 400 },
      { id: "howToJoin", label: "How to join", type: "textarea", max: 300 },
      {
        id: "countLabel",
        label: "Words next to the number of organizations",
        type: "text",
        max: 60,
        help: "The number itself is counted automatically.",
      },
      { id: "ctaTitle", label: "Bottom box: heading", type: "text", max: 80 },
      { id: "ctaText", label: "Bottom box: paragraph", type: "textarea", max: 300 },
    ],
    defaults: {
      bannerSubtitle: "Lead. Serve. Create. Belong — find your org at NU Clark.",
      kicker: organizationsIntro.kicker,
      heading: organizationsIntro.heading,
      lead: organizationsIntro.lead,
      howToJoin: organizationsIntro.howToJoin,
      countLabel: "recognized organizations",
      ctaTitle: "Ready to join?",
      ctaText:
        "Watch for recruitment weeks, org fairs on the events calendar, or ask Student Development and the USC about getting involved.",
    } satisfies StudentOrganizations,
  },
  {
    id: "student-services",
    page: "Student Life: Services",
    title: "Services page text",
    help: "The office hours box and its quick links. The offices themselves stay in the code for now.",
    path: "/student-life/services",
    fields: [
      { id: "bannerSubtitle", label: "Text under the page title", type: "textarea", max: 300 },
      { id: "hoursLabel", label: "Small label", type: "text", max: 40 },
      { id: "title", label: "Heading", type: "text", max: 120 },
      { id: "hoursText", label: "Office hours", type: "textarea", max: 300 },
      {
        id: "links",
        label: "Quick links",
        type: "list",
        itemLabel: "Link",
        maxItems: 8,
        help: "The round buttons in the blue box.",
        fields: [
          { id: "label", label: "Button text", type: "text" },
          {
            id: "href",
            label: "Link",
            type: "url",
            help: "A page on the site like /admissions/apply-now, or a full address starting with https://",
          },
        ],
      },
    ],
    defaults: {
      bannerSubtitle: servicesIntro.lead,
      hoursLabel: "Office hours",
      title: servicesIntro.title,
      hoursText: OFFICE_HOURS,
      links: quickLinks.map((l) => ({ label: l.label, href: l.href })),
    } satisfies StudentServices,
  },
];
