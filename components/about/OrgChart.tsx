"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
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

type Tone = OrgTone | "top" | "lead";

/** NU navy family — one language instead of a rainbow of department colors. */
const tones: Record<Tone, string> = {
  lead: "bg-navy text-white shadow-sm",
  top: "bg-[#e8eef8] text-[#101f55] ring-1 ring-[#c5d0e6]",
  finance: "bg-[#1f2f7a] text-white",
  corporate: "bg-[#2f54b0] text-white",
  admin: "bg-[#3d4f8a] text-white",
  hcm: "bg-[#24477b] text-white",
  it: "bg-[#6c8ad6] text-white",
  academic: "bg-[#2a5a9e] text-white",
  strategy: "bg-[#1a275e] text-white",
  ops: "bg-[#2f54b0] text-white",
  services: "bg-[#3d63b8] text-white",
  administration: "bg-[#5c6b8a] text-white",
};

const headAccent: Record<OrgTone, string> = {
  finance: "bg-gold",
  corporate: "bg-[#f0d060]",
  admin: "bg-[#c9d2e3]",
  hcm: "bg-gold",
  it: "bg-[#9eb4e8]",
  academic: "bg-[#f0d060]",
  strategy: "bg-gold",
  ops: "bg-gold",
  services: "bg-[#f0d060]",
  administration: "bg-[#c9d2e3]",
};

const connector = "border-[#2f54b0]";
const line = "bg-[#2f54b0]";
const branch =
  "relative pt-5 before:absolute before:top-0 before:right-0 before:left-0 before:border-t-2 before:border-[#2f54b0] first:before:left-[var(--anchor,50%)] last:before:right-[calc(100%_-_var(--anchor,50%))] after:absolute after:top-0 after:left-[var(--anchor,50%)] after:-ml-px after:h-5 after:border-l-2 after:border-[#2f54b0]";
const railItem =
  "relative [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:inset-y-0 [&:not(:last-child)]:before:-left-2.5 [&:not(:last-child)]:before:border-l-2 [&:not(:last-child)]:before:border-[#2f54b0]";
const railBox =
  "before:absolute before:-top-2.5 before:-left-2.5 before:h-[calc(50%_+_0.625rem)] before:border-l-2 before:border-[#2f54b0] after:absolute after:top-1/2 after:-left-2.5 after:w-2.5 after:border-t-2 after:border-[#2f54b0]";
const subBox =
  "before:absolute before:-top-2.5 before:-left-2.5 before:h-[calc(50%_+_0.625rem)] before:w-2.5 before:border-b-2 before:border-l-2 before:border-[#2f54b0]";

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
      className={`relative flex min-h-10 items-center justify-center rounded-lg px-2.5 py-2 text-center text-[0.65rem] leading-snug font-semibold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

function GroupHead({ group }: { group: OrgGroup }) {
  return (
    <div className="flex h-13 flex-col overflow-hidden rounded-lg bg-white ring-1 ring-[#d5dceb]">
      <h3 className="flex flex-1 items-center justify-center px-2 text-center text-[0.68rem] leading-tight font-bold text-[#101f55]">
        {group.name}
      </h3>
      <span
        aria-hidden="true"
        className={`h-1 ${headAccent[group.tone]}`}
      />
    </div>
  );
}

function SubUnits({ unit, tone }: { unit: OrgUnit; tone: Tone }) {
  if (!unit.under?.length) return null;
  return (
    <ul aria-label={`Under ${unit.name}`} className="mt-2.5 ml-4 space-y-2.5">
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

function Stack({ group }: { group: OrgGroup }) {
  return (
    <div className="w-[7.25rem]">
      <GroupHead group={group} />
      <ul className="mt-2.5 ml-2.5 space-y-2.5">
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

function Split({ group }: { group: OrgGroup }) {
  const half = Math.ceil(group.units.length / 2);
  const withSubs = group.units.filter((unit) => unit.under?.length);
  return (
    <div className="w-[15.5rem]">
      <GroupHead group={group} />
      <div className="relative mt-2.5">
        <span
          aria-hidden="true"
          className={`absolute -top-2.5 bottom-6 left-1/2 -ml-px w-0.5 ${line}`}
        />
        <ul
          className="grid grid-flow-col grid-cols-2 gap-x-5 gap-y-2.5"
          style={{ gridTemplateRows: `repeat(${half}, 3.25rem)` }}
        >
          {group.units.map((unit, index) => (
            <li
              key={unit.name}
              className={`relative after:absolute after:top-1/2 after:w-2.5 after:border-t-2 after:border-[#2f54b0] ${
                index < half ? "after:left-full" : "after:right-full"
              }`}
            >
              <Box tone={group.tone} className="h-full">
                {unit.name}
              </Box>
            </li>
          ))}
        </ul>
      </div>
      {withSubs.map((unit) => (
        <div key={unit.name} className="w-[7.25rem]">
          <SubUnits unit={unit} tone={group.tone} />
        </div>
      ))}
    </div>
  );
}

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
    ? `w-7 border-t-2 border-dashed ${connector}`
    : `h-0.5 w-8 ${line}`;
  return (
    <div className="grid w-full grid-cols-[1fr_2px_1fr]">
      <ul className="flex flex-col items-end gap-2.5 py-3">
        {left.map((name) => (
          <li key={name} className="flex items-center">
            <Box tone="top" className="w-30">
              {name}
            </Box>
            <span aria-hidden="true" className={arm} />
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className={line} />
      <ul className="flex flex-col items-start gap-2.5 py-3">
        {right.map((name) => (
          <li key={name} className="flex items-center">
            <span aria-hidden="true" className={arm} />
            <Box tone="top" className="w-30">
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
      <Box tone="lead" className="min-h-12 w-44 text-xs">
        {orgCampusTitle}
      </Box>
      <SideOffices
        left={orgCampusOffices.slice(0, half)}
        right={orgCampusOffices.slice(half)}
        dashed
      />
      <span aria-hidden="true" className={`h-5 w-0.5 ${line}`} />
      <ul className="flex items-start justify-center">
        <li
          className={`${branch} px-2.5`}
          style={{ "--anchor": "4rem" } as CSSProperties}
        >
          <div className="flex items-start gap-2.5">
            <div className="relative after:absolute after:top-6 after:left-full after:h-[2.5rem] after:w-[8rem] after:border-t-2 after:border-r-2 after:border-[#2f54b0]">
              <Stack group={academicOps} />
            </div>
            <div className="mt-[4.25rem]">
              <Split group={academicServices} />
            </div>
          </div>
        </li>
        {rest.map((group) => (
          <li key={group.name} className={`${branch} px-2.5`}>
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

function ChartBody() {
  return (
    <div className="inline-block px-8 py-7 sm:px-10 sm:py-8">
      <div className="flex flex-col items-center">
        <Box tone="lead" className="min-h-12 w-52 text-sm tracking-normal">
          {orgPresident}
        </Box>
        <SideOffices
          left={orgPresidentOffices.left}
          right={orgPresidentOffices.right}
        />
        <span aria-hidden="true" className={`h-5 w-0.5 ${line}`} />
      </div>
      <ul className="flex items-start">
        {orgUniversityGroups.map((group) => (
          <li key={group.name} className={`${branch} px-1`}>
            <Stack group={group} />
          </li>
        ))}
        <li
          className={`${branch} ml-3 border-l-2 border-dashed border-[#2f54b0] px-5 pb-2`}
        >
          <CampusOperations />
        </li>
      </ul>
      <p className="mt-5 max-w-3xl text-xs text-[#535a70]">{orgChartNote}</p>
    </div>
  );
}

function IconExpand() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7M21 15v6m0 0h-6m6 0l-7-7M3 9V3m0 0h6M3 3l7 7"
      />
    </svg>
  );
}

function IconClose() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function useFitScale(
  frameRef: RefObject<HTMLDivElement | null>,
  contentRef: RefObject<HTMLDivElement | null>,
) {
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  const measure = useCallback(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;
    const available = frame.clientWidth;
    const needed = content.scrollWidth;
    const naturalHeight = content.offsetHeight;
    if (needed <= 0 || available <= 0 || naturalHeight <= 0) return;
    const scale = Math.min(1, available / needed);
    setFit({ scale, height: Math.ceil(naturalHeight * scale) });
  }, [frameRef, contentRef]);

  useLayoutEffect(() => {
    measure();
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(frame);
    if (content) ro.observe(content);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [frameRef, contentRef, measure]);

  return fit;
}

export function OrgChart() {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { scale: fit, height: fitHeight } = useFitScale(frameRef, contentRef);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
      if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)));
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "-") {
        e.preventDefault();
        setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)));
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault();
        setZoom(1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <section aria-labelledby="org-chart-title" className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="org-chart-title"
            className="font-serif text-3xl leading-tight tracking-tight text-[#101f55] sm:text-4xl"
          >
            {orgChartTitle}
          </h2>
          <p className="mt-1 text-sm text-[#535a70]">{orgChartEffective}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setOpen(true);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#c9d2e3] bg-white px-4 py-2 text-sm font-semibold text-[#101f55] shadow-sm transition hover:border-[#101f55] hover:bg-[#f8f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
        >
          <IconExpand />
          View Full Screen
        </button>
      </header>

      <div
        ref={frameRef}
        role="region"
        aria-label="Table of organization"
        className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#d8d4c7] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-royal"
        style={fitHeight ? { height: fitHeight } : undefined}
      >
        <div
          className="origin-top-left will-change-transform"
          style={{
            transform: `scale(${fit})`,
            width: fit < 1 ? `${100 / fit}%` : "100%",
          }}
        >
          <div ref={contentRef} className="w-max max-w-none">
            <ChartBody />
          </div>
        </div>
      </div>

      <p className="text-xs text-[#535a70]">
        The full chart is scaled to fit this page. Open full screen to zoom and
        pan.
      </p>

      {open ? (
        <div
          className="fixed inset-0 z-[200] flex flex-col bg-[#0f172a]/85 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Organization chart full screen view"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy px-4 py-3 text-white sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold sm:text-base">
                {orgChartTitle}
              </p>
              <p className="text-xs text-white/70">{orgChartEffective}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-white/20 bg-white/5">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))
                  }
                  className="grid min-h-10 min-w-10 place-items-center rounded-l-full text-lg hover:bg-white/10"
                  aria-label="Zoom out"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="min-h-10 min-w-14 border-x border-white/20 px-2 text-xs font-semibold hover:bg-white/10"
                  aria-label="Reset zoom"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))
                  }
                  className="grid min-h-10 min-w-10 place-items-center rounded-r-full text-lg hover:bg-white/10"
                  aria-label="Zoom in"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                <IconClose />
                Close
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-3 sm:p-6">
            <div className="mx-auto w-max min-w-full">
              <div
                className="mx-auto w-max origin-top rounded-2xl bg-white shadow-2xl transition-transform duration-200 ease-out"
                style={{ transform: `scale(${zoom})` }}
              >
                <ChartBody />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 bg-navy/90 px-4 py-2 text-center text-xs text-white/70">
            Scroll to pan. Use + / − to zoom. Press Esc to close.
          </div>
        </div>
      ) : null}
    </section>
  );
}
