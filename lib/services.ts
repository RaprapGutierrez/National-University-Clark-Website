// Student support offices for /student-life/services
// Contacts: https://www.nu.edu.ph/nu-clark/contact-us

import { APPLY_URL } from "@/lib/site";
import { ADMISSIONS_EMAIL, ADMISSIONS_PHONE } from "@/lib/scholarships";

export type OfficeService = {
  name: string;
  text?: string;
};

export type ServiceOffice = {
  title: string;
  short: string;
  text: string;
  services?: OfficeService[];
  location?: string;
  hours?: string[];
  facebook?: string;
  email?: string;
  phone?: string;
  href?: string;
  hrefLabel?: string;
};

export type ServiceGroup = {
  id: string;
  title: string;
  text: string;
  offices: ServiceOffice[];
};

export const OFFICE_HOURS =
  "Administrative and academic support offices are open Monday to Friday, 8:00 AM to 5:00 PM.";

export const servicesIntro = {
  title: "Campus offices that support you",
  lead: "From application to graduation — counseling, records, payments, health, IT, and student life.",
};

export const serviceGroups: ServiceGroup[] = [
  {
    id: "getting-in",
    title: "Getting in",
    text: "Start here if you are applying or already preparing to enroll.",
    offices: [
      {
        title: "Admissions Office",
        short: "AD",
        text: "Help with applying, requirements, scholarships, and enrollment.",
        services: [
          {
            name: "Application assistance",
            text: "Guidance on how to apply and what to submit.",
          },
          {
            name: "Requirements checking",
            text: "Review of your admission documents.",
          },
          {
            name: "Scholarship information",
            text: "Details on available scholarships and grants.",
          },
          {
            name: "Enrollment guidance",
            text: "Steps to complete your enrollment.",
          },
        ],
        email: ADMISSIONS_EMAIL,
        phone: ADMISSIONS_PHONE,
        href: APPLY_URL,
        hrefLabel: "Apply online",
      },
      {
        title: "Registrar’s Office",
        short: "RO",
        text: "Student records, transcript of records, certificates, and your Certificate of Registration.",
        services: [
          {
            name: "Transcript of Records",
            text: "Request your official transcript.",
          },
          {
            name: "Certificate of Registration",
            text: "Proof of your enrollment each term.",
          },
          {
            name: "Certifications",
            text: "Certificate of enrollment, grades, and good moral.",
          },
          {
            name: "Student records",
            text: "Safekeeping and updating of your academic records.",
          },
        ],
        email: "registrar@nu-clark.edu.ph",
      },
      {
        title: "Accounting and Treasury Office",
        short: "AT",
        text: "Tuition and fee payments, and your Official Receipt.",
        services: [
          { name: "Tuition and fee payment", text: "Pay your assessed fees." },
          { name: "Official Receipt", text: "Receipt for payments made." },
          {
            name: "Billing and assessment inquiries",
            text: "Questions about your account balance.",
          },
        ],
        email: "accounting@nu-clark.edu.ph",
      },
    ],
  },
  {
    id: "student-support",
    title: "Student support",
    text: "Wellness, counseling, conduct, and campus life beyond class.",
    offices: [
      {
        title: "Guidance Services Office",
        short: "GS",
        text: "Counseling and support for your academic, personal, and career concerns.",
        services: [
          {
            name: "Individual Inventory Service",
            text: "Continuous and cooperative process of gathering and documenting pertinent information.",
          },
          {
            name: "Information Service",
            text: "Accumulates and disseminates relevant information on the different guidance-related and psychoeducational programs and activities.",
          },
          {
            name: "Counseling Service",
            text: "Handles personal encounters with students.",
          },
          {
            name: "Follow-up Service",
            text: "Continuously monitors students’ progress.",
          },
          {
            name: "Consultation Service",
            text: "Works with other people, such as parents, teachers, school administrators, or community members.",
          },
          {
            name: "Referral Service",
            text: "Refers special cases to appropriate agencies.",
          },
          {
            name: "Career and Placement Service",
            text: "Assists students to progress satisfactorily from one grade or year level to another and helps them find their appropriate place in the field of work.",
          },
          {
            name: "Testing Service",
            text: "Uses appropriate standardized tests.",
          },
          {
            name: "Research and Evaluation Service",
            text: "Collects and analyzes information to assess the effectiveness of counseling programs and services.",
          },
          {
            name: "Support Group Management Service",
            text: "Aids the different special student populations.",
          },
        ],
        location: "Room 619, 6th Floor",
        hours: ["Mon to Fri: 7:00 AM – 7:00 PM", "Sat: 8:30 AM – 5:30 PM"],
        facebook: "NU Clark - Guidance Services Office",
        email: "gso@nu-clark.edu.ph",
      },
      {
        title: "Student Development and Activities Office",
        short: "SD",
        text: "Organizations, campus activities, SDAO scholarships, and student development programs.",
        services: [
          {
            name: "Student organizations",
            text: "Accreditation and support for councils and clubs.",
          },
          {
            name: "Campus activities and events",
            text: "Planning and approval of student activities.",
          },
          {
            name: "SDAO scholarships",
            text: "Information and applications for SDAO scholarships.",
          },
          {
            name: "Leadership and development programs",
            text: "Trainings and programs for student leaders.",
          },
        ],
        email: "sdao@nu-clark.edu.ph",
      },
      {
        title: "Health Services Office (Clinic)",
        short: "HS",
        text: "Basic health care and first aid on campus.",
        services: [
          {
            name: "First aid",
            text: "Immediate care for minor injuries on campus.",
          },
          {
            name: "Basic health consultation",
            text: "Check-ups for common concerns.",
          },
          {
            name: "Health records and clearance",
            text: "Student health records and medical documents.",
          },
          {
            name: "Health programs",
            text: "Campus health awareness activities.",
          },
        ],
        email: "hso@nu-clark.edu.ph",
      },
      {
        title: "Discipline Office",
        short: "DO",
        text: "Student conduct, school rules, and discipline concerns. Visit the office on campus during office hours.",
        services: [
          {
            name: "Student conduct",
            text: "Guidance on the school rules and the student handbook.",
          },
          {
            name: "Discipline concerns",
            text: "Handling and recording of conduct cases.",
          },
          {
            name: "ID and uniform policies",
            text: "Reminders and concerns on dress code and campus IDs.",
          },
        ],
      },
    ],
  },
  {
    id: "campus-systems",
    title: "Campus systems",
    text: "Accounts, portals, and day-to-day campus technology.",
    offices: [
      {
        title: "Information Technology Services Office",
        short: "IT",
        text: "Help with school systems, accounts, and campus IT services.",
        services: [
          {
            name: "Account support",
            text: "Help with your school email and portal accounts.",
          },
          {
            name: "School systems assistance",
            text: "Support for portals and online platforms.",
          },
          {
            name: "Network and Wi-Fi",
            text: "Campus internet and connectivity concerns.",
          },
          {
            name: "Computer and equipment support",
            text: "Technical help for campus computers.",
          },
        ],
        email: "itso@nu-clark.edu.ph",
      },
    ],
  },
];

export const quickLinks = [
  { label: "Apply now", href: "/admissions/apply-now" },
  { label: "Requirements", href: "/admissions/requirements" },
  { label: "Scholarships", href: "/admissions/scholarships" },
  { label: "Campus events", href: "/student-life/events" },
];
