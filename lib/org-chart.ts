// Table of Organization: Separate Campus B, effective 2nd term AY 2025–2026.
// To change the chart, edit the names below. Each group has a color (tone)
// and a list of units. A unit can have smaller units under it.

export type OrgTone =
  | "finance"
  | "corporate"
  | "admin"
  | "hcm"
  | "it"
  | "academic"
  | "strategy"
  | "ops"
  | "services"
  | "administration";

export type OrgUnit = { name: string; under?: string[] };
export type OrgGroup = { name: string; tone: OrgTone; units: OrgUnit[] };

export const orgChartTitle = "Table of Organization · Separate Campus B";
export const orgChartEffective = "Effective 2nd term, AY 2025–2026";

export const orgPresident = "President / CEO";

/** Offices that report straight to the President. */
export const orgPresidentOffices = {
  left: ["Payroll", "Data Privacy"],
  right: ["Internal Audit", "Legacy Office"],
};

/** University-wide functions (the seven columns on the left of the chart). */
export const orgUniversityGroups: OrgGroup[] = [
  {
    name: "Finance Services",
    tone: "finance",
    units: [
      { name: "Accounting, Reporting & Compliance" },
      { name: "Controllership" },
      { name: "Treasury" },
    ],
  },
  {
    name: "Corporate & International Relations",
    tone: "corporate",
    units: [
      { name: "Admissions" },
      { name: "Alumni Affairs" },
      { name: "Business Development and Linkages" },
      { name: "Corporate Marketing & Communications" },
      { name: "Resource Development" },
    ],
  },
  {
    name: "Administrative Services",
    tone: "admin",
    units: [
      { name: "Asset Management" },
      { name: "Health Services" },
      { name: "Logistics" },
      { name: "Security and Safety" },
      { name: "Construction and Facilities Management", under: ["Physical Facilities"] },
    ],
  },
  {
    name: "Human Capital Management",
    tone: "hcm",
    units: [
      { name: "Data Management" },
      { name: "Faculty Services" },
      { name: "Employee Relations" },
      { name: "Organizational Development" },
      { name: "Recruitment and Start-up" },
      { name: "Talent Development" },
      { name: "Total Rewards" },
    ],
  },
  {
    name: "Information Technology",
    tone: "it",
    units: [
      { name: "Academic Technology" },
      { name: "Technology Development" },
      { name: "Technology Services" },
    ],
  },
  {
    name: "Academic Operations",
    tone: "academic",
    units: [
      { name: "Program Development" },
      { name: "Standards for Licensure Programs" },
    ],
  },
  {
    name: "Strategy & Quality Management",
    tone: "strategy",
    units: [
      { name: "Accreditation Assessment & Certification" },
      { name: "Compliance & Quality Assurance" },
      { name: "Institutional Performance & Devt" },
      { name: "Institutional Strategic Planning" },
    ],
  },
];

export const orgCampusTitle = "Campus Operations";

/** Units that sit beside Campus Operations. */
export const orgCampusOffices = ["Quality Management", "Faculty Services", "Data Privacy"];

export const orgCampusGroups: OrgGroup[] = [
  {
    name: "Academic Operations",
    tone: "ops",
    units: [
      { name: "Schools" },
      { name: "Senior High School" },
      { name: "Research" },
    ],
  },
  {
    name: "Academic Services",
    tone: "services",
    units: [
      { name: "Registrar’s Office" },
      { name: "Learning Resource Center" },
      { name: "Education Technology" },
      { name: "Community Extension", under: ["NSTP"] },
      { name: "Academic Industry Linkages & Placement" },
      { name: "Guidance Services" },
      { name: "Student Development & Activities" },
      { name: "Student Discipline" },
    ],
  },
  {
    name: "Administration",
    tone: "administration",
    units: [
      { name: "Admissions" },
      { name: "Human Resources" },
      { name: "Health Services" },
      { name: "Physical Facilities" },
      { name: "IT Systems" },
      { name: "Asset Management" },
      { name: "Marketing" },
      { name: "Security" },
      { name: "Safety" },
      { name: "Alumni*" },
    ],
  },
  {
    name: "Finance",
    tone: "finance",
    units: [{ name: "General Accounting" }, { name: "Treasury" }],
  },
];

export const orgChartNote =
  "* Applicable to NU Campus with sufficient number of graduates.";
