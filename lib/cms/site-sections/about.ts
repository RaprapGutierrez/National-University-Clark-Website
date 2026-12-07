import type { SiteSection } from "@/lib/cms/site-schema";
import {
  campusContact,
  campusDirectors,
  campusPhotos,
  admissionsEmail,
  milestones,
  strategicDirections,
} from "@/lib/about";
import { sections } from "@/lib/site";

export type AboutOverviewText = {
  intro: string;
  tourLabel: string;
  exploreLabel: string;
  contentsHeading: string;
  resourcesHeading: string;
  resources: { title: string; description: string; href: string; action: string }[];
  hymnHeading: string;
  hymnVideoId: string;
};

export type AboutStoryText = {
  heading: string;
  paragraphs: string[];
  historyLinkLabel: string;
  portraitCaption: string;
  milestonesHeading: string;
  milestones: { year: string; title: string; text: string; href: string; link: string }[];
};

export type AboutLeadershipText = {
  chartHeading: string;
  rootLabel: string;
  directors: { role: string; name: string; description: string }[];
  chartLinks: { label: string; href: string }[];
  officesHeading: string;
  offices: { name: string; description: string }[];
  officesLinkLabel: string;
  boardHeading: string;
  board: { name: string; role: string; portrait: string }[];
  boardLinkLabel: string;
};

export type AboutVmgoText = {
  visionTitle: string;
  vision: string;
  missionTitle: string;
  mission: string;
  missionLinkLabel: string;
  goalsHeading: string;
  goalsIntro: string;
  goals: { goal: string; objective: string }[];
  goalsLinkLabel: string;
};

export type AboutValuesText = {
  valuesHeading: string;
  principlesTitle: string;
  principlesText: string;
  values: { name: string; description: string; image: string }[];
  attributesHeading: string;
  attributes: { name: string; icon: string }[];
};

export type AboutAccreditationText = {
  recordsHeading: string;
  records: {
    category: string;
    title: string;
    description: string;
    href: string;
    link: string;
  }[];
  verifyHeading: string;
  verifyItems: { title: string; text: string }[];
  contactText: string;
  contactLinkLabel: string;
  qualityText: string;
  qualityLinkLabel: string;
};

export type AboutRecognitionsText = {
  heading: string;
  intro: string;
  recordsLinkLabel: string;
  items: { org: string; logo: string; title: string }[];
  overviewLinkLabel: string;
};

export type AboutTourText = {
  tourHeading: string;
  tourVideoId: string;
  galleryHeading: string;
  photos: { src: string; caption: string }[];
  visitHeading: string;
  addressTitle: string;
  address: string[];
  directionsLabel: string;
  officeTitle: string;
  officeHours: string;
  phone: string;
  email: string;
  visitLinkLabel: string;
  programsLinkLabel: string;
};

const org = (name: string, key: string) => ({
  org: name,
  logo: `/about/recognition-${key}.webp`,
});

export const aboutSections: SiteSection[] = [
  {
    id: "about-overview",
    page: "About: Overview",
    title: "About page (main)",
    help: "The text at the top of the About page, the Resources and the university hymn video.",
    path: "/about",
    fields: [
      { id: "intro", label: "Text under the page title", type: "textarea", max: 400 },
      { id: "tourLabel", label: "Yellow button: text", type: "text", max: 40 },
      { id: "exploreLabel", label: "Outline button: text", type: "text", max: 40 },
      { id: "contentsHeading", label: "Heading above the About pages", type: "text", max: 80 },
      { id: "resourcesHeading", label: "Resources: heading", type: "text", max: 80 },
      {
        id: "resources",
        label: "Resources",
        type: "list",
        itemLabel: "Resource",
        maxItems: 8,
        help: "A link that starts with / (a file on this website) is downloaded. A full address opens in a new page.",
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "description", label: "Short description", type: "textarea" },
          { id: "href", label: "Link", type: "url" },
          { id: "action", label: "Button text", type: "text" },
        ],
      },
      { id: "hymnHeading", label: "Video: heading", type: "text", max: 80 },
      {
        id: "hymnVideoId",
        label: "Video: YouTube code",
        type: "text",
        max: 20,
        help: "The code after v= in the YouTube address, for example mtnyFP46MMM.",
      },
    ],
    defaults: {
      intro: sections.find((s) => s.slug === "about")?.intro ?? "",
      tourLabel: "Take a campus tour",
      exploreLabel: "Explore About NU Clark",
      contentsHeading: "Explore About NU Clark",
      resourcesHeading: "Resources",
      resources: [
        {
          title: "Brochure",
          description:
            "Get an overview of National University’s programs and campus life.",
          href: "https://drive.google.com/file/d/1t8Bn-_q9IBj8_IWvFtZhJgNT5rtAMiz9/view",
          action: "Open brochure",
        },
        {
          title: "Student Handbook",
          description:
            "Read National University’s student policies and guidelines for academic year 2023–2024.",
          href: "/about/NU-Student-Handbook-2023-2024.pdf",
          action: "Download handbook",
        },
      ],
      hymnHeading: "National University Hymn",
      hymnVideoId: "mtnyFP46MMM",
    } satisfies AboutOverviewText,
  },
  {
    id: "about-story",
    page: "About: Our Story",
    title: "Our Story",
    help: "The history text and the milestones timeline.",
    path: "/about/our-story",
    fields: [
      { id: "heading", label: "Heading", type: "text", max: 80 },
      { id: "paragraphs", label: "Story", type: "lines", help: "One paragraph per line." },
      { id: "historyLinkLabel", label: "History link: text", type: "text", max: 80 },
      { id: "portraitCaption", label: "Text under the portrait", type: "text", max: 120 },
      { id: "milestonesHeading", label: "Timeline heading", type: "text", max: 60 },
      {
        id: "milestones",
        label: "Milestones",
        type: "list",
        itemLabel: "Milestone",
        maxItems: 20,
        help: "The link is optional.",
        fields: [
          { id: "year", label: "Year", type: "text" },
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "What happened", type: "textarea" },
          { id: "href", label: "Link (optional)", type: "url" },
          { id: "link", label: "Link text (optional)", type: "text" },
        ],
      },
    ],
    defaults: {
      heading: "From Quiapo to Clark",
      paragraphs: [
        "National University began in 1900 as Colegio Filipino, a school founded by Don Mariano Fortunato Jhocson in Quiapo, Manila.",
        "In 2023, NU opened its tenth campus in Mabalacat City, bringing senior high school and college programs to Clark.",
      ],
      historyLinkLabel: "Read National University’s history",
      portraitCaption: "Don Mariano F. Jhocson, founder of National University",
      milestonesHeading: "Milestones",
      milestones: milestones.map((m) => ({
        year: m.year,
        title: m.title,
        text: m.text,
        href: (m as { href?: string }).href ?? "",
        link: (m as { link?: string }).link ?? "",
      })),
    } satisfies AboutStoryText,
  },
  {
    id: "about-leadership",
    page: "About: Leadership",
    title: "Leadership",
    help: "The campus directors, campus offices and the National University board.",
    path: "/about/leadership",
    fields: [
      { id: "chartHeading", label: "Chart: heading", type: "text", max: 80 },
      { id: "rootLabel", label: "Chart: box on the left", type: "text", max: 40 },
      {
        id: "directors",
        label: "Campus directors",
        type: "list",
        itemLabel: "Director",
        maxItems: 6,
        fields: [
          { id: "role", label: "Position", type: "text" },
          { id: "name", label: "Name", type: "text" },
          { id: "description", label: "What they lead", type: "textarea" },
        ],
      },
      {
        id: "chartLinks",
        label: "Links under the chart",
        type: "list",
        itemLabel: "Link",
        maxItems: 4,
        fields: [
          { id: "label", label: "Link text", type: "text" },
          { id: "href", label: "Link", type: "url" },
        ],
      },
      { id: "officesHeading", label: "Offices: heading", type: "text", max: 80 },
      {
        id: "offices",
        label: "Campus offices",
        type: "list",
        itemLabel: "Office",
        maxItems: 12,
        fields: [
          { id: "name", label: "Office", type: "text" },
          { id: "description", label: "What it does", type: "textarea" },
        ],
      },
      { id: "officesLinkLabel", label: "Offices: link text", type: "text", max: 80 },
      { id: "boardHeading", label: "Board: heading", type: "text", max: 80 },
      {
        id: "board",
        label: "Board of Directors",
        type: "list",
        itemLabel: "Member",
        maxItems: 16,
        help: "The first 3 members are shown larger.",
        fields: [
          { id: "name", label: "Name", type: "text" },
          { id: "role", label: "Position", type: "text" },
          { id: "portrait", label: "Photo", type: "image" },
        ],
      },
      { id: "boardLinkLabel", label: "Board: link text", type: "text", max: 80 },
    ],
    defaults: {
      chartHeading: "Campus organizational chart",
      rootLabel: "NU Clark",
      directors: campusDirectors.map((d) => ({
        role: d.role,
        name: d.name,
        description: d.description,
      })),
      chartLinks: [
        {
          label: "NU leadership announcement",
          href: "https://www.linkedin.com/posts/nationaluph_congratulations-to-our-executive-director-activity-7378744285229150208-2Igv",
        },
        { label: "Request the full organizational chart", href: campusContact },
      ],
      officesHeading: "Campus offices",
      offices: [
        { name: "Admissions", description: "Applications, enrollment, and visits." },
        { name: "Registrar", description: "Student records and academic documents." },
        { name: "Accounting", description: "Tuition payments and student accounts." },
        { name: "Guidance Services", description: "Counseling and student well-being." },
      ],
      officesLinkLabel: "Open the campus contact directory",
      boardHeading: "National University Board of Directors",
      board: [
        { name: "Dr. Hans T. Sy", role: "Chairman of the Board", portrait: "/about/board-hans-sy.webp" },
        { name: "Teddy Ocampo", role: "Former President of National University", portrait: "/about/board-teddy-ocampo.webp" },
        { name: "Dr. Renato Carlos H. Ermita Jr.", role: "President and CEO of National University", portrait: "/about/board-renato-ermita.webp" },
        { name: "Herbert Sy", role: "Board Member", portrait: "/about/board-herbert-sy.webp" },
        { name: "Susan Dimacali", role: "Board Member", portrait: "/about/board-susan-dimacali.webp" },
        { name: "Nilo Ocampo", role: "Board Member", portrait: "/about/board-nilo-ocampo.webp" },
        { name: "Elizabeth Sy", role: "Board Member", portrait: "/about/board-elizabeth-sy.webp" },
      ],
      boardLinkLabel: "View National University’s board listing",
    } satisfies AboutLeadershipText,
  },
  {
    id: "about-vmgo",
    page: "About: VMGO",
    title: "Vision, mission and goals",
    help: "The vision, the mission and the list of goals and objectives.",
    path: "/about/vmgo",
    fields: [
      { id: "visionTitle", label: "Vision: title", type: "text", max: 40 },
      { id: "vision", label: "Vision", type: "textarea", max: 600 },
      { id: "missionTitle", label: "Mission: title", type: "text", max: 40 },
      { id: "mission", label: "Mission", type: "textarea", max: 600 },
      { id: "missionLinkLabel", label: "Link under them: text", type: "text", max: 80 },
      { id: "goalsHeading", label: "Goals: heading", type: "text", max: 80 },
      { id: "goalsIntro", label: "Goals: introduction", type: "textarea", max: 300 },
      {
        id: "goals",
        label: "Goals and objectives",
        type: "list",
        itemLabel: "Goal",
        maxItems: 12,
        fields: [
          { id: "goal", label: "Goal", type: "text" },
          { id: "objective", label: "Objective", type: "textarea" },
        ],
      },
      { id: "goalsLinkLabel", label: "Goals: link text", type: "text", max: 80 },
    ],
    defaults: {
      visionTitle: "Vision",
      vision:
        "National University aims to lead in Asia and earn international recognition for teaching, research, and sustainable community development that contribute to nation-building.",
      missionTitle: "Mission",
      mission:
        "Guided by its core values and the Filipino heritage it calls Dynamic Filipinism, NU commits to quality education that is accessible, affordable, and transformative.",
      missionLinkLabel: "Read the official mission, vision, and values",
      goalsHeading: "Goals and objectives",
      goalsIntro:
        "A summary of National University’s 2026–2031 strategic directions.",
      goals: strategicDirections.map((s) => ({
        goal: s.goal,
        objective: s.objective,
      })),
      goalsLinkLabel: "Read the university’s strategic directions",
    } satisfies AboutVmgoText,
  },
  {
    id: "about-values",
    page: "About: VMGO",
    title: "Core values and graduate attributes",
    help: "The five core values and the graduate attributes.",
    path: "/about/vmgo",
    fields: [
      { id: "valuesHeading", label: "Core values: heading", type: "text", max: 80 },
      { id: "principlesTitle", label: "Blue box: title", type: "text", max: 60 },
      { id: "principlesText", label: "Blue box: text", type: "textarea", max: 400 },
      {
        id: "values",
        label: "Core values",
        type: "list",
        itemLabel: "Value",
        maxItems: 10,
        fields: [
          { id: "name", label: "Name", type: "text" },
          { id: "description", label: "Description", type: "textarea" },
          { id: "image", label: "Icon", type: "image" },
        ],
      },
      { id: "attributesHeading", label: "Attributes: heading", type: "text", max: 100 },
      {
        id: "attributes",
        label: "Graduate attributes",
        type: "list",
        itemLabel: "Attribute",
        maxItems: 16,
        fields: [
          { id: "name", label: "Name", type: "text" },
          { id: "icon", label: "Icon", type: "image" },
        ],
      },
    ],
    defaults: {
      valuesHeading: "Core Values",
      principlesTitle: "Principles",
      principlesText:
        "These values guide NU faculty, staff, and students in pursuing ethical scholarship, improving how they work, and serving their communities.",
      values: [
        {
          name: "Integrity",
          description:
            "We act honestly, treat people fairly, and do what is right in our dealings with others. Our choices reflect who we are.",
          image: "/about/value-integrity.png",
        },
        {
          name: "Compassion",
          description:
            "We value people, pay attention to what they are going through, and respond with care and understanding in every situation.",
          image: "/about/value-compassion.png",
        },
        {
          name: "Innovation",
          description:
            "We improve established ways of working through creative changes that address a real need and help us respond as circumstances evolve.",
          image: "/about/value-innovation.png",
        },
        {
          name: "Resilience",
          description:
            "We draw on our strength of character to meet difficulties, adapt to setbacks, and recover so we can keep going.",
          image: "/about/value-resilience.png",
        },
        {
          name: "Patriotism",
          description:
            "Love of country is central to our university community. We show that commitment through service to the Philippines and respect for what it stands for.",
          image: "/about/value-patriotism.png",
        },
      ],
      attributesHeading: "Graduate Attributes Intended for Nationalians",
      attributes: [
        { name: "Leadership and Teamwork", icon: "/about/attribute-leadership.svg" },
        { name: "Responsible Citizenship", icon: "/about/attribute-citizenship.svg" },
        { name: "Innovative, Creative, and Critical Thinking", icon: "/about/attribute-thinking.svg" },
        { name: "Academic and Professional Competence", icon: "/about/attribute-competence.svg" },
        { name: "Effective Communication", icon: "/about/attribute-communication.svg" },
        { name: "Whole-person Character", icon: "/about/attribute-character.svg" },
        { name: "Life and Career Skills Orientation", icon: "/about/attribute-life-career.svg" },
        { name: "Technological Literacy", icon: "/about/attribute-technology.svg" },
      ],
    } satisfies AboutValuesText,
  },
  {
    id: "about-accreditation",
    page: "About: Accreditation",
    title: "Public records and what to verify",
    help: "The public records for NU Clark and the advice on what to check before enrolling.",
    path: "/about/accreditation",
    fields: [
      { id: "recordsHeading", label: "Records: heading", type: "text", max: 100 },
      {
        id: "records",
        label: "Public records",
        type: "list",
        itemLabel: "Record",
        maxItems: 12,
        fields: [
          { id: "category", label: "Small label", type: "text" },
          { id: "title", label: "Title", type: "text" },
          { id: "description", label: "Description", type: "textarea" },
          { id: "href", label: "Link", type: "url" },
          { id: "link", label: "Link text", type: "text" },
        ],
      },
      { id: "verifyHeading", label: "Checklist: heading", type: "text", max: 100 },
      {
        id: "verifyItems",
        label: "Checklist",
        type: "list",
        itemLabel: "Item",
        maxItems: 6,
        fields: [
          { id: "title", label: "Title", type: "text" },
          { id: "text", label: "Explanation", type: "textarea" },
        ],
      },
      { id: "contactText", label: "Contact box: text", type: "textarea", max: 300 },
      { id: "contactLinkLabel", label: "Contact box: link text", type: "text", max: 60 },
      { id: "qualityText", label: "Quality management: text", type: "textarea", max: 300 },
      { id: "qualityLinkLabel", label: "Quality management: link text", type: "text", max: 80 },
    ],
    defaults: {
      recordsHeading: "Public records for NU Clark",
      records: [
        {
          category: "CHED Region III",
          title: "Regional program registry",
          description:
            "Look up National University Clark, Incorporated under Pampanga to see its listed programs.",
          href: "https://region3.ched.gov.ph/resources/program-registry",
          link: "Open the CHED program registry",
        },
        {
          category: "Government recognition",
          title: "AB Political Science",
          description:
            "NU Clark’s program page lists CHED Government Recognition for AB Political Science.",
          href: "https://www.nu.edu.ph/nu-clark/programs/ab-political-science",
          link: "See the published program record",
        },
        {
          category: "PACUCOA orientation visit",
          title: "Senior High School",
          description:
            "National University reported a PACUCOA orientation visit for NU Clark’s Senior High School programs.",
          href: "https://www.linkedin.com/feed/update/urn:li:activity:7455139026103296000",
          link: "Read NU’s announcement",
        },
      ],
      verifyHeading: "What to verify before enrolling",
      verifyItems: [
        {
          title: "Government recognition",
          text: "Ask for the CHED recognition or authorization that applies to your specific program at NU Clark.",
        },
        {
          title: "Program accreditation",
          text: "Ask for the accrediting body, current accreditation level, and validity dates for the Clark offering.",
        },
      ],
      contactText:
        "Contact NU Clark with the exact program name to request its current documentation.",
      contactLinkLabel: "Contact NU Clark",
      qualityText:
        "National University also publishes its quality commitments and the PACUCOA program list for NU Manila.",
      qualityLinkLabel: "View NU Clark Quality Management",
    } satisfies AboutAccreditationText,
  },
  {
    id: "about-recognitions",
    page: "About: Accreditation",
    title: "Recognitions and certifications",
    help: "The logos and awards at the bottom of the Accreditation page.",
    path: "/about/accreditation",
    fields: [
      { id: "heading", label: "Heading", type: "text", max: 120 },
      {
        id: "intro",
        label: "Introduction",
        type: "textarea",
        max: 400,
        help: "The link to the public records is added at the end of this text.",
      },
      { id: "recordsLinkLabel", label: "Link to the public records: text", type: "text", max: 60 },
      {
        id: "items",
        label: "Recognitions",
        type: "list",
        itemLabel: "Recognition",
        maxItems: 24,
        fields: [
          { id: "org", label: "Organization", type: "text" },
          { id: "logo", label: "Logo", type: "image" },
          { id: "title", label: "Recognition", type: "text" },
        ],
      },
      { id: "overviewLinkLabel", label: "Bottom link: text", type: "text", max: 80 },
    ],
    defaults: {
      heading: "Accreditation, recognitions, and certifications",
      intro:
        "National University lists these awards, certifications, and program statuses in its institutional overview. For current campus-specific information, see the",
      recordsLinkLabel: "NU Clark public records",
      items: [
        { ...org("QS Stars", "qs"), title: "Three-star rating" },
        { ...org("TÜV Rheinland", "tuv"), title: "ISO 9001:2015 Certificate" },
        { ...org("Microsoft", "microsoft"), title: "Showcase School 2025–2026" },
        { ...org("CHED", "ched"), title: "Autonomous Award" },
        { ...org("CHED", "ched"), title: "Center of Excellence in IT Education" },
        { ...org("FAAP", "faap"), title: "Candidate Status, MS Sanitary Engineering" },
        { ...org("FAAP", "faap"), title: "Level 3, AB English" },
        { ...org("FAAP", "faap"), title: "Level 3, Computer Engineering" },
        { ...org("FAAP", "faap"), title: "Level 3, Bachelor of Secondary Education" },
        { ...org("FAAP", "faap"), title: "Level 3, Business Administration" },
      ],
      overviewLinkLabel: "View National University’s published overview",
    } satisfies AboutRecognitionsText,
  },
  {
    id: "about-tour",
    page: "About: Campus Tour",
    title: "Campus Tour",
    help: "The tour video, the photo gallery and the visit information.",
    path: "/about/campus-tour",
    fields: [
      { id: "tourHeading", label: "Video: heading", type: "text", max: 80 },
      {
        id: "tourVideoId",
        label: "Video: YouTube code",
        type: "text",
        max: 20,
        help: "The code after v= in the YouTube address, for example d7SNxrYSodI.",
      },
      { id: "galleryHeading", label: "Gallery: heading", type: "text", max: 80 },
      {
        id: "photos",
        label: "Gallery photos",
        type: "list",
        itemLabel: "Photo",
        maxItems: 16,
        help: "The first 2 photos are shown larger.",
        fields: [
          { id: "src", label: "Photo", type: "image" },
          { id: "caption", label: "Caption", type: "text" },
        ],
      },
      { id: "visitHeading", label: "Visit: heading", type: "text", max: 80 },
      { id: "addressTitle", label: "Address: title", type: "text", max: 60 },
      { id: "address", label: "Address", type: "lines", help: "One line of the address per line." },
      { id: "directionsLabel", label: "Directions link: text", type: "text", max: 60 },
      { id: "officeTitle", label: "Office: title", type: "text", max: 60 },
      { id: "officeHours", label: "Office: days and hours", type: "text", max: 120 },
      { id: "phone", label: "Office: phone", type: "text", max: 40 },
      { id: "email", label: "Office: email", type: "text", max: 120 },
      { id: "visitLinkLabel", label: "First link: text", type: "text", max: 60 },
      { id: "programsLinkLabel", label: "Second link: text", type: "text", max: 60 },
    ],
    defaults: {
      tourHeading: "Virtual tour",
      tourVideoId: "d7SNxrYSodI",
      galleryHeading: "Campus gallery",
      photos: campusPhotos.map((p) => ({ src: p.src, caption: p.caption })),
      visitHeading: "Plan your visit",
      addressTitle: "Campus address",
      address: [
        "Clark Tech Hub 8, SM City Clark Expansion",
        "Barangay Dau, Mabalacat City, Pampanga 2010",
      ],
      directionsLabel: "Get directions",
      officeTitle: "Admissions Office",
      officeHours: "Monday to Friday, 8 am to 5 pm.",
      phone: "0919 081 4634",
      email: admissionsEmail,
      visitLinkLabel: "Ask about a campus visit",
      programsLinkLabel: "Explore programs",
    } satisfies AboutTourText,
  },
];
