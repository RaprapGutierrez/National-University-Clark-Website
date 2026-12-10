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
} from "@/lib/org-chart";

/** Colors follow the official chart. Each tone has a header color and a side-line color. */
const TONE: Record<OrgTone, { head: string; line: string }> = {
  finance: { head: "bg-[#3d6a28] text-white", line: "border-[#3d6a28]" },
  corporate: { head: "bg-[#2f6fd6] text-white", line: "border-[#2f6fd6]" },
  admin: { head: "bg-[#5f6b7d] text-white", line: "border-[#8a95a5]" },
  hcm: { head: "bg-[#6a3fb0] text-white", line: "border-[#6a3fb0]" },
  it: { head: "bg-[#6dbbea] text-[#0b2a4a]", line: "border-[#6dbbea]" },
  academic: { head: "bg-[#74bf3e] text-[#10290a]", line: "border-[#74bf3e]" },
  strategy: { head: "bg-[#c4313a] text-white", line: "border-[#c4313a]" },
  ops: { head: "bg-[#bb5429] text-white", line: "border-[#bb5429]" },
  services: { head: "bg-[#74bf3e] text-[#10290a]", line: "border-[#74bf3e]" },
  administration: { head: "bg-[#9c4527] text-white", line: "border-[#9c4527]" },
};

function Stem({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`mx-auto h-7 w-0.5 bg-[#7da7dc] ${className}`} />;
}

function Office({ name }: { name: string }) {
  return (
    <li className="rounded-md bg-[#6dbbea] px-3 py-2 text-center text-xs font-extrabold tracking-wide text-[#0b2a4a] uppercase">
      {name}
    </li>
  );
}

function Group({ group }: { group: OrgGroup }) {
  const tone = TONE[group.tone];
  return (
    <li className="overflow-hidden rounded-md border border-[#d8d4c7] bg-white">
      <h4 className={`px-3 py-2 text-xs leading-snug font-extrabold tracking-wide uppercase ${tone.head}`}>
        {group.name}
      </h4>
      <ul className="space-y-1.5 p-3">
        {group.units.map((unit) => (
          <li key={unit.name} className={`border-l-4 pl-2.5 text-[13px] leading-snug text-[#101f55] ${tone.line}`}>
            {unit.name}
            {unit.under && (
              <ul className="mt-1.5 ml-2 space-y-1">
                {unit.under.map((sub) => (
                  <li key={sub} className={`border-l-2 pl-2 text-xs text-[#535a70] ${tone.line}`}>
                    {sub}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </li>
  );
}

function Panel({
  title,
  children,
  offices,
}: {
  title: string;
  children: React.ReactNode;
  offices?: string[];
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#9fb6d6] bg-[#f7f9fd] p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h3 className="rounded-md bg-[#6dbbea] px-3 py-2 text-sm font-extrabold tracking-wide text-[#0b2a4a] uppercase">
          {title}
        </h3>
        {offices && (
          <ul className="flex flex-wrap gap-2" aria-label={`Offices beside ${title}`}>
            {offices.map((name) => (
              <li key={name} className="rounded-md border border-[#6dbbea] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0b2a4a]">
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </div>
  );
}

/** The organizational chart, drawn with text so it stays sharp and readable on any screen. */
export function OrgChart() {
  return (
    <section aria-labelledby="org-chart">
      <h2 id="org-chart" className="mb-2 border-b-2 border-gold pb-3 font-serif text-3xl tracking-tight sm:text-4xl">
        Organizational chart
      </h2>
      <p className="mb-5 text-sm leading-relaxed text-[#535a70]">
        {orgChartTitle}. {orgChartEffective}.
      </p>

      <div className="rounded-lg border border-[#d8d4c7] bg-white p-3 sm:p-5">
        {/* President and the offices that report to the President */}
        <div className="mx-auto grid max-w-3xl items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <ul className="grid grid-cols-2 gap-2 sm:order-none sm:grid-cols-1">
            {orgPresidentOffices.left.map((name) => (
              <Office key={name} name={name} />
            ))}
          </ul>
          <div className="rounded-md bg-navy px-6 py-4 text-center text-base font-extrabold tracking-wide text-white uppercase sm:text-lg">
            {orgPresident}
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-1">
            {orgPresidentOffices.right.map((name) => (
              <Office key={name} name={name} />
            ))}
          </ul>
        </div>

        <Stem />

        <div className="space-y-5">
          <Panel title="University functions">
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {orgUniversityGroups.map((group) => (
                <Group key={group.name} group={group} />
              ))}
            </ul>
          </Panel>

          <Panel title={orgCampusTitle} offices={orgCampusOffices}>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {orgCampusGroups.map((group) => (
                <Group key={group.name} group={group} />
              ))}
            </ul>
          </Panel>
        </div>

        <p className="mt-4 text-xs text-[#535a70]">{orgChartNote}</p>
      </div>
    </section>
  );
}
