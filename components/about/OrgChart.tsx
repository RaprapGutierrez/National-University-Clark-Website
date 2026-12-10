import type { CSSProperties, ReactNode } from "react";
import {
  orgCampusGroups,
  orgCampusOffices,
  orgCampusTitle,
  orgChartEffective,
  orgChartNote,
  orgChartTitle,
  orgPresident,
  orgPresidentOffices,
  orgUniversityGroups,
  type OrgGroup,
  type OrgTone,
  type OrgUnit,
} from "@/lib/org-chart";

/*
 * Landscape table of organization, laid out like the printed chart:
 * President on top, university-wide groups in columns on the left,
 * a dashed divider, and Campus Operations with its own tree on the right.
 * The chart is wider than the page, so it scrolls sideways inside its frame.
 * All connector lines are CSS pseudo-elements; the content stays plain lists.
 */

type Tone = OrgTone | "top";

const tones: Record<Tone, string> = {
  top: "bg-[#8fd3f2] text-[#0d2a4d]",
  finance: "bg-[#4a7a2c] text-white",
  corporate: "bg-[#2f7cd3] text-white",
  admin: "bg-[#7d8895] text-white",
  hcm: "bg-[#5a3ea6] text-white",
  it: "bg-[#8fd0f2] text-[#0d2a4d]",
  academic: "bg-[#7ccf55] text-[#14320c]",
  strategy: "bg-[#bd323a] text-white",
  ops: "bg-[#c75a26] text-white",
  services: "bg-[#86cf45] text-[#14320c]",
  administration: "bg-[#9b3e28] text-white",
};

const line = "bg-[#5b8fd1]";

/* A child hanging from a horizontal bus. --anchor moves the drop point (default: centre). */
const branch =
  "relative pt-6 before:absolute before:top-0 before:right-0 before:left-0 before:border-t-2 before:border-[#5b8fd1] first:before:left-[var(--anchor,50%)] last:before:right-[calc(100%_-_var(--anchor,50%))] after:absolute after:top-0 after:left-[var(--anchor,50%)] after:-ml-px after:h-6 after:border-l-2 after:border-[#5b8fd1]";

/* Vertical rail down the left of a stack; it keeps going past every item but the last. */
const railItem =
  "relative [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:inset-y-0 [&:not(:last-child)]:before:-left-3 [&:not(:last-child)]:before:border-l-2 [&:not(:last-child)]:before:border-[#5b8fd1]";

/* The rail reaching each box, plus the short arm into its middle. */
const railBox =
  "before:absolute before:-top-3 before:-left-3 before:h-[calc(50%_+_0.75rem)] before:border-l-2 before:border-[#5b8fd1] after:absolute after:top-1/2 after:-left-3 after:w-3 after:border-t-2 after:border-[#5b8fd1]";

/* L-shaped line from the box above into a sub-unit. */
const subBox =
  "before:absolute before:-top-3 before:-left-3 before:h-[calc(50%_+_0.75rem)] before:w-3 before:border-b-2 before:border-l-2 before:border-[#5b8fd1]";

function Box({
  tone,
  className = "",
  children,
}: {
  tone: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative flex min-h-12 items-center justify-center rounded-sm px-2 py-1.5 text-center text-[0.625rem] leading-tight font-bold tracking-wide uppercase shadow-[0_3px_0_#4b5160] ${tones[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

function GroupHead({ group }: { group: OrgGroup }) {
  return (
    <div className="flex h-14 flex-col border-l-[3px] border-[#9aa1ad] bg-white shadow-sm">
      <h3 className="flex flex-1 items-center justify-center px-2 text-center text-[0.6875rem] leading-tight font-bold text-[#1d2446] uppercase">
        {group.name}
      </h3>
      <span aria-hidden="true" className={`h-2 ${tones[group.tone]}`} />
    </div>
  );
}

function SubUnits({ unit, tone }: { unit: OrgUnit; tone: Tone }) {
  if (!unit.under?.length) return null;
  return (
    <ul aria-label={`Under ${unit.name}`} className="mt-3 ml-5 space-y-3">
      {unit.under.map((name) => (
        <li key={name}>
          <Box tone={tone} className={subBox}>
            {name}
          </Box>
        </li>
      ))}
    </ul>
  );
}

/* A group with its units stacked in one column. */
function Stack({ group }: { group: OrgGroup }) {
  return (
    <div className="w-[7rem]">
      <GroupHead group={group} />
      <ul className="mt-3 ml-3 space-y-3">
        {group.units.map((unit) => (
          <li key={unit.name} className={railItem}>
            <Box tone={group.tone} className={railBox}>
              {unit.name}
            </Box>
            <SubUnits unit={unit} tone={group.tone} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* A group with its units in two columns around a centre rail. */
function Split({ group }: { group: OrgGroup }) {
  const half = Math.ceil(group.units.length / 2);
  const withSubs = group.units.filter((unit) => unit.under?.length);

  return (
    <div className="w-[15.5rem]">
      <GroupHead group={group} />
      <div className="relative mt-3">
        <span
          aria-hidden="true"
          className={`absolute -top-3 bottom-7 left-1/2 -ml-px w-0.5 ${line}`}
        />
        <ul
          className="grid grid-flow-col grid-cols-2 gap-x-6 gap-y-3"
          style={{ gridTemplateRows: `repeat(${half}, 3.5rem)` }}
        >
          {group.units.map((unit, index) => (
            <li
              key={unit.name}
              className={`relative after:absolute after:top-1/2 after:w-3 after:border-t-2 after:border-[#5b8fd1] ${index < half ? "after:left-full" : "after:right-full"}`}
            >
              <Box tone={group.tone} className="h-full">
                {unit.name}
              </Box>
            </li>
          ))}
        </ul>
      </div>
      {withSubs.map((unit) => (
        <div key={unit.name} className="w-[7rem]">
          <SubUnits unit={unit} tone={group.tone} />
        </div>
      ))}
    </div>
  );
}

/* Offices hanging off a stem on either side (President, Campus Operations). */
function SideOffices({
  left,
  right,
  dashed = false,
}: {
  left: string[];
  right: string[];
  dashed?: boolean;
}) {
  const arm = dashed
    ? "w-8 border-t-2 border-dashed border-[#5b8fd1]"
    : `h-0.5 w-10 ${line}`;
  return (
    <div className="grid w-full grid-cols-[1fr_2px_1fr]">
      <ul className="flex flex-col items-end gap-3 py-4">
        {left.map((name) => (
          <li key={name} className="flex items-center">
            <Box tone="top" className="w-32">
              {name}
            </Box>
            <span aria-hidden="true" className={arm} />
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className={line} />
      <ul className="flex flex-col items-start gap-3 py-4">
        {right.map((name) => (
          <li key={name} className="flex items-center">
            <span aria-hidden="true" className={arm} />
            <Box tone="top" className="w-32">
              {name}
            </Box>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CampusOperations() {
  const [academicOps, academicServices, ...rest] = orgCampusGroups;
  const half = Math.ceil(orgCampusOffices.length / 2);

  return (
    <div className="flex flex-col items-center">
      <Box tone="top" className="min-h-14 w-48 text-xs">
        {orgCampusTitle}
      </Box>
      <SideOffices
        left={orgCampusOffices.slice(0, half)}
        right={orgCampusOffices.slice(half)}
        dashed
      />
      <span aria-hidden="true" className={`h-6 w-0.5 ${line}`} />
      <ul className="flex items-start justify-center">
        <li
          className={`${branch} px-3`}
          style={{ "--anchor": "4.25rem" } as CSSProperties}
        >
          {/* Academic Services branches off Academic Operations, as on the printed chart */}
          <div className="flex items-start gap-3">
            <div className="relative after:absolute after:top-7 after:left-full after:h-[2.75rem] after:w-[8.5rem] after:border-t-2 after:border-r-2 after:border-[#5b8fd1]">
              <Stack group={academicOps} />
            </div>
            <div className="mt-[4.5rem]">
              <Split group={academicServices} />
            </div>
          </div>
        </li>
        {rest.map((group) => (
          <li key={group.name} className={`${branch} px-3`}>
            {group.units.length > 4 ? (
              <Split group={group} />
            ) : (
              <Stack group={group} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OrgChart() {
  return (
    <section aria-labelledby="org-chart-title" className="space-y-4">
      <header>
        <h2
          id="org-chart-title"
          className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl"
        >
          {orgChartTitle}
        </h2>
        <p className="mt-1 text-sm text-[#535a70]">{orgChartEffective}</p>
      </header>

      <p className="text-xs text-[#535a70]">
        The chart is wide. Scroll sideways to see all of it.
      </p>

      <div
        role="region"
        aria-label="Table of organization"
        tabIndex={0}
        className="overflow-x-auto rounded-lg border border-[#d8d4c7] bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-royal"
      >
        <div className="w-max p-6 sm:p-8">
          {/* President and the offices that report straight to them */}
          <div className="flex flex-col items-center">
            <Box tone="top" className="min-h-14 w-56 text-sm">
              {orgPresident}
            </Box>
            <SideOffices
              left={orgPresidentOffices.left}
              right={orgPresidentOffices.right}
            />
            <span aria-hidden="true" className={`h-6 w-0.5 ${line}`} />
          </div>

          {/* University-wide groups, then Campus Operations past the dashed line */}
          <ul className="flex items-start">
            {orgUniversityGroups.map((group) => (
              <li key={group.name} className={`${branch} px-1.5`}>
                <Stack group={group} />
              </li>
            ))}
            <li
              className={`${branch} ml-4 border-l-2 border-dashed border-[#5b8fd1] px-6 pb-4`}
            >
              <CampusOperations />
            </li>
          </ul>
        </div>
      </div>

      <p className="text-xs text-[#535a70]">{orgChartNote}</p>
    </section>
  );
}
