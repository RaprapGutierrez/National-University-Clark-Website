import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PageItem, Section } from "@/lib/site";
import { founderPortrait } from "@/lib/about";
import { getSiteContent } from "@/lib/cms/site-content";
import type { AboutOverviewText } from "@/lib/cms/site-sections/about";
import { AboutIcon } from "./AboutIcon";
import {
  Accreditation,
  CampusTour,
  Leadership,
  OurStory,
  Vmgo,
} from "./AboutSections";
import { CampusHighlights } from "./CampusHighlights";
import { UniversityHymn } from "./CampusMedia";
import { OrgChart } from "./OrgChart";

const frame = "mx-auto w-full max-w-[77rem] px-5 sm:px-8";
const heroFrame = "mx-auto max-w-6xl px-4 sm:px-5";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-royal";
const surface =
  "bg-[linear-gradient(180deg,#f7f5ef_0%,#faf9f5_28%,#faf9f5_100%)] text-[#101f55] [&+footer]:mt-0";

const details = {
  "our-story": { View: OurStory, icon: "book" },
  leadership: { View: Leadership, icon: "users" },
  vmgo: { View: Vmgo, icon: "target" },
  accreditation: { View: Accreditation, icon: "file" },
  "campus-tour": { View: CampusTour, icon: "building" },
} as const;

export function aboutPageTitle(page: PageItem) {
  return page.slug === "vmgo"
    ? "Vision, Mission, Goals & Objectives"
    : page.title;
}

function AboutHeader({
  page,
  children,
}: {
  page?: PageItem;
  children?: ReactNode;
}) {
  return (
    <>
      {children && (
        <div
          data-cms-design-lock=""
          className="relative overflow-hidden border-b-4 border-gold bg-navy text-white sm:border-b-[6px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_12%,rgba(245,197,24,0.14),transparent_40%),radial-gradient(ellipse_at_92%_8%,rgba(108,138,214,0.22),transparent_46%)]"
          />
          <div className={`relative ${heroFrame}`}>{children}</div>
        </div>
      )}
      <nav
        aria-label="Breadcrumb"
        className="bg-transparent text-sm text-[#535a70]"
      >
        <ol className={`${frame} flex flex-wrap items-center gap-2.5 py-4 sm:py-5`}>
          <li>
            <Link href="/" className={`hover:underline ${focus}`}>
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <AboutIcon name="chevron-right" className="size-3 text-[#6b6f7f]" />
          </li>
          <li>
            {page ? (
              <Link href="/about" className={`hover:underline ${focus}`}>
                About
              </Link>
            ) : (
              <span
                aria-current="page"
                className="font-semibold text-[#101f55]"
              >
                About
              </span>
            )}
          </li>
          {page && (
            <>
              <li aria-hidden="true">
                <AboutIcon
                  name="chevron-right"
                  className="size-3 text-[#6b6f7f]"
                />
              </li>
              <li aria-current="page" className="font-semibold text-[#101f55]">
                {page.title}
              </li>
            </>
          )}
        </ol>
      </nav>
    </>
  );
}

export async function AboutOverview({ section }: { section: Section }) {
  const content = await getSiteContent("about-overview");
  const story = section.pages.find((page) => page.slug === "our-story");
  const links = section.pages.filter((page) => page.slug !== "our-story");

  return (
    <div className={surface}>
      <AboutHeader>
        <div className="grid items-end gap-8 pt-7 pb-8 sm:gap-10 sm:pt-9 sm:pb-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12 lg:pt-10 lg:pb-11">
          <div className="pb-1 lg:pb-3">
            <p className="mb-2.5 text-[11px] font-bold tracking-[0.2em] text-gold uppercase">
              National University
            </p>
            <h1 className="max-w-[12ch] font-serif text-[clamp(2.5rem,6.5vw,4.25rem)] leading-[0.98] tracking-[-0.03em]">
              About{" "}
              <span className="whitespace-nowrap text-gold">NU Clark</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-white/88 sm:mt-5 sm:text-[1.05rem]">
              {content.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
              <Link
                href="/about/campus-tour"
                className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-gold px-6 py-3 font-bold text-navy transition-colors hover:bg-[#ffda51] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              >
                <AboutIcon name="play" /> {content.tourLabel}
              </Link>
              <a
                href="#about-contents"
                className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-5 py-2.5 font-bold transition-colors hover:border-white/55 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              >
                {content.exploreLabel}
              </a>
            </div>
          </div>
          <CampusHighlights />
        </div>
      </AboutHeader>
      <main
        className={`${frame} space-y-14 pt-1 pb-16 sm:space-y-16 sm:pb-24`}
      >
        <section aria-labelledby="about-contents">
          <h2
            id="about-contents"
            className="mb-7 max-w-2xl scroll-mt-6 font-serif text-3xl leading-tight tracking-tight sm:mb-9 sm:text-4xl"
            tabIndex={-1}
          >
            {content.contentsHeading}
          </h2>

          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            {story && (
              <Link
                href="/about/our-story"
                className={`group block ${focus}`}
              >
                <div className="relative aspect-[5/4] overflow-hidden bg-[#ded7c7] sm:aspect-[4/3]">
                  <Image
                    {...founderPortrait}
                    fill
                    sizes="(min-width: 1232px) 560px, (min-width: 1024px) 48vw, 100vw"
                    className="object-cover object-[center_12%] transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0d1740]/80 via-[#0d1740]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <h3 className="font-serif text-3xl leading-tight text-white sm:text-[2.15rem]">
                      {story.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
                      {story.summary}
                    </p>
                    <span
                      aria-hidden="true"
                      className="mt-4 inline-flex size-10 items-center justify-center rounded-full bg-gold text-navy transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none"
                    >
                      <AboutIcon name="arrow-right" className="size-4" />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            <ul className="divide-y divide-[#e4dfd2] border-y border-[#e4dfd2] lg:pt-0">
              {links.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`/about/${page.slug}`}
                    className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 px-1 py-5 transition-colors hover:bg-[#efe9db]/55 sm:gap-5 sm:px-2 sm:py-5 ${focus}`}
                  >
                    <span className="mt-0.5 grid size-10 place-items-center bg-navy text-gold transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none">
                      <AboutIcon
                        name={details[page.slug as keyof typeof details].icon}
                        className="size-[1.05rem]"
                      />
                    </span>
                    <div>
                      <h3 className="font-serif text-[1.35rem] leading-tight tracking-tight sm:text-2xl">
                        {page.title}
                      </h3>
                      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#535a70]">
                        {page.summary}
                      </p>
                    </div>
                    <AboutIcon
                      name="arrow-right"
                      className="mt-2 size-5 shrink-0 text-[#8a816b] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-navy motion-reduce:transform-none"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <AboutResources content={content} />

        <div className="mx-auto max-w-4xl">
          <UniversityHymn
            heading={content.hymnHeading}
            videoId={content.hymnVideoId}
          />
        </div>
      </main>
    </div>
  );
}

function AboutResources({ content }: { content: AboutOverviewText }) {
  return (
    <section aria-labelledby="about-resources">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2
          id="about-resources"
          className="font-serif text-3xl tracking-tight sm:text-4xl"
        >
          {content.resourcesHeading}
        </h2>
        <span
          aria-hidden="true"
          className="h-px min-w-[6rem] flex-1 bg-gradient-to-r from-gold to-transparent"
        />
      </div>
      <ul className="grid gap-8 sm:grid-cols-2 sm:gap-10">
        {content.resources.map(
          ({ title, description, href, action }, index) => {
            const download = href.startsWith("/");
            return (
              <li
                key={`${title}-${index}`}
                className="group relative flex flex-col items-start pl-5 before:absolute before:top-1 before:bottom-1 before:left-0 before:w-[3px] before:rounded-full before:bg-gold before:content-['']"
              >
                <h3 className="text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 mb-5 max-w-md text-sm leading-relaxed text-[#535a70]">
                  {description}
                </p>
                <a
                  href={href}
                  download={download || undefined}
                  className={`mt-auto inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold text-navy underline decoration-navy/25 underline-offset-4 transition-colors hover:decoration-navy ${focus}`}
                >
                  <AboutIcon
                    name="file"
                    className="size-4 shrink-0 text-[#a62c2c]"
                  />
                  {action}
                  <AboutIcon
                    name={download ? "download" : "external"}
                    className="size-3.5 shrink-0 text-royal transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none"
                  />
                </a>
              </li>
            );
          },
        )}
      </ul>
    </section>
  );
}

export function AboutDetail({
  page,
  section,
}: {
  page: PageItem;
  section: Section;
}) {
  const { View } = details[page.slug as keyof typeof details];
  const nextPage =
    section.pages[
      section.pages.findIndex((entry) => entry.slug === page.slug) + 1
    ];

  return (
    <div className={surface}>
      <AboutHeader page={page} />
      <div
        className={`${frame} grid items-start gap-6 pt-2 pb-14 sm:pb-20 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-12 lg:pt-7 xl:grid-cols-[210px_minmax(0,1fr)] xl:gap-16`}
      >
        <nav
          aria-label="About NU Clark"
          className="lg:sticky lg:top-[var(--about-rail-top)]"
        >
          <Link
            href="/about"
            className={`hidden pb-4 text-xs font-bold tracking-[.09em] text-[#535a70] uppercase hover:text-[#101f55] hover:underline lg:inline-block ${focus}`}
          >
            About NU Clark
          </Link>
          <ul className="flex flex-wrap gap-x-1 gap-y-1 lg:flex-col lg:gap-1">
            {section.pages.map((entry) => {
              const current = entry.slug === page.slug;
              return (
                <li key={entry.slug}>
                  <Link
                    href={`/about/${entry.slug}`}
                    aria-current={current ? "page" : undefined}
                    className={`group flex min-h-10 items-center justify-between rounded-xl px-3 py-2 text-sm whitespace-nowrap transition-colors ${focus} ${current ? "bg-navy font-bold text-white shadow-sm" : "font-medium text-[#535a70] hover:bg-[#efe9db]/80 hover:text-[#101f55]"}`}
                  >
                    {entry.title}
                    {current && (
                      <AboutIcon
                        name="chevron-right"
                        className="hidden size-3.5 text-gold lg:block"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className="min-w-0">
          <header className="mb-8 sm:mb-10">
            <h1 className="max-w-[23ch] font-serif text-[clamp(2.625rem,6vw,4.625rem)] leading-[1.02] tracking-[-.04em] text-balance">
              {aboutPageTitle(page)}
            </h1>
            <span
              aria-hidden="true"
              className="mt-4 block h-1 w-16 rounded-full bg-gold"
            />
          </header>
          <div className="space-y-12 sm:space-y-16">
            <View />
            {page.slug === "leadership" && <OrgChart />}
            <nav
              aria-label="Continue exploring About"
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-2 text-sm font-semibold"
            >
              <Link
                href="/about"
                className={`inline-flex min-h-10 items-center gap-2 hover:underline ${focus}`}
              >
                <AboutIcon name="arrow-left" /> About NU Clark
              </Link>
              {nextPage && (
                <Link
                  href={`/about/${nextPage.slug}`}
                  className={`inline-flex min-h-10 items-center gap-2 hover:underline ${focus}`}
                >
                  {nextPage.title} <AboutIcon name="arrow-right" />
                </Link>
              )}
            </nav>
          </div>
        </main>
      </div>
    </div>
  );
}
