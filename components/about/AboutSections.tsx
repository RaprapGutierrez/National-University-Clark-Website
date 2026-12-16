import Image from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import {
  campusContact,
  campusMap,
  founderPortrait,
  qualityManagement,
  universityOverview,
  universityStrategicPlan,
} from "@/lib/about";
import { getSiteContent } from "@/lib/cms/site-content";
import { AboutIcon } from "./AboutIcon";
import { CampusGallery, TourVideo } from "./CampusMedia";
import { GraduateAttributes, UniversityValues } from "./UniversityValues";
import { UniversityBoard } from "./UniversityBoard";
import { UniversityRecognitions } from "./UniversityRecognitions";

const heading = "mb-5 font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]";
const copy = "leading-relaxed text-[#475264]";
const rule = "border-[#d8d4c7]";
const ruledList = "divide-y divide-[#d8d4c7] border-y border-[#d8d4c7]";
const sourceLink = "inline-flex items-center gap-1.5 text-sm font-semibold text-[#24477b] underline decoration-[#24477b]/35 underline-offset-4 hover:decoration-current";

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={sourceLink}>
      {children}
      <AboutIcon name="external" className="size-3.5 shrink-0" />
    </a>
  );
}

// 0919 081 4634 -> tel:+639190814634
function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `tel:+63${digits.slice(1)}` : `tel:+${digits}`;
}

export async function OurStory() {
  const c = await getSiteContent("about-story");

  return (
    <div className="grid items-start gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
      <section aria-labelledby="from-quiapo">
        <h2 id="from-quiapo" className="mb-5 font-serif text-[clamp(2.1rem,3.5vw,3.15rem)] leading-[1.05] tracking-tight text-[#101f55]">
          {c.heading}
        </h2>
        {c.paragraphs.map((p, i) => (
          <p key={i} className={i === 0 ? copy : `mt-4 ${copy}`}>
            {p}
          </p>
        ))}
        <div className="mt-5">
          <SourceLink href={universityOverview}>{c.historyLinkLabel}</SourceLink>
        </div>
        <figure className="mt-7 max-w-md">
          <Image
            {...founderPortrait}
            width={612}
            height={714}
            sizes="(min-width: 1280px) 448px, (min-width: 768px) 45vw, min(92vw, 448px)"
            className="h-auto w-full bg-[#e8e0cc]"
          />
          <figcaption className={`mt-3 border-l-2 border-[#bd8b17] pl-3 text-xs ${copy}`}>
            {c.portraitCaption}
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="milestones">
        <h2 id="milestones" className={heading}>{c.milestonesHeading}</h2>
        <ol className="ml-1 border-l border-[#b9c1d3]">
          {c.milestones.map(({ year, title, text, href, link }, i) => (
            <li
              key={`${year}-${i}`}
              className="relative pb-6 pl-5 last:pb-0 before:absolute before:top-2 before:-left-[5px] before:size-[9px] before:border before:border-[#101f55] before:bg-gold before:content-['']"
            >
              <time dateTime={year} className="block font-serif text-2xl leading-7 tabular-nums text-[#101f55]">
                {year}
              </time>
              <h3 className="mt-1.5 font-semibold text-[#101f55]">{title}</h3>
              <p className={`mt-1 ${copy}`}>{text}</p>
              {href && (
                <div className="mt-2">
                  <SourceLink href={href}>{link || "Read more"}</SourceLink>
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export async function Leadership() {
  const c = await getSiteContent("about-leadership");

  return (
    <>
      <section aria-labelledby="organization">
        <h2 id="organization" className={heading}>{c.chartHeading}</h2>
        <div className={`rounded-xl border bg-[#f7f5ef] px-4 py-6 sm:px-7 sm:py-8 ${rule}`}>
          <ul>
            <li className="grid items-stretch gap-3 sm:grid-cols-[8.5rem_2.5rem_minmax(0,1fr)] sm:gap-0 lg:grid-cols-[10.5rem_3.5rem_minmax(0,1fr)]">
              <div className="flex items-center justify-center sm:justify-start">
                <div className="inline-flex min-h-13 items-center gap-2.5 rounded-md border-l-[3px] border-gold bg-navy px-4 py-2.5 text-sm font-semibold text-white sm:w-full">
                  <AboutIcon name="building" className="size-5 shrink-0 text-gold" />
                  {c.rootLabel}
                </div>
              </div>
              <div aria-hidden="true" className="relative grid h-5 justify-items-center sm:h-auto sm:block">
                <div className="h-full w-px bg-[#8a816b] sm:absolute sm:top-1/2 sm:left-0 sm:h-px sm:w-1/2" />
                <div className="absolute inset-y-1/4 left-1/2 hidden w-px bg-[#8a816b] sm:block" />
                <div className="absolute top-1/4 right-0 left-1/2 hidden h-px bg-[#8a816b] sm:block" />
                <div className="absolute right-0 bottom-1/4 left-1/2 hidden h-px bg-[#8a816b] sm:block" />
              </div>
              <ul className="grid gap-2.5 sm:grid-rows-2 sm:gap-3">
                {c.directors.map(({ role, name, description }, i) => (
                  <li key={`${role}-${i}`} className={`grid content-center gap-1 rounded-md border bg-white px-4 py-3.5 shadow-sm sm:px-5 ${rule}`}>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#24477b]">{role}</h3>
                    <p className="font-serif text-xl leading-tight tracking-tight text-[#101f55]">{name}</p>
                    <p className={`text-sm ${copy}`}>{description}</p>
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          {c.chartLinks.map((l, i) => (
            <SourceLink key={`${l.href}-${i}`} href={l.href}>
              {l.label}
            </SourceLink>
          ))}
        </div>
      </section>

      <section aria-labelledby="campus-offices">
        <h2 id="campus-offices" className={heading}>{c.officesHeading}</h2>
        <dl className={ruledList}>
          {c.offices.map(({ name, description }, i) => (
            <div key={`${name}-${i}`} className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-5">
              <dt className="font-semibold text-[#101f55]">{name}</dt>
              <dd className={copy}>{description}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <SourceLink href={campusContact}>{c.officesLinkLabel}</SourceLink>
        </div>
      </section>
      <UniversityBoard
        heading={c.boardHeading}
        members={c.board}
        linkLabel={c.boardLinkLabel}
      />
    </>
  );
}

export async function Vmgo() {
  const [c, v] = await Promise.all([
    getSiteContent("about-vmgo"),
    getSiteContent("about-values"),
  ]);

  return (
    <>
      <div>
        <div className={`grid gap-6 border-b pb-6 sm:grid-cols-2 sm:gap-0 sm:pb-7 ${rule}`}>
          <section className="sm:pr-7">
            <h2 className="mb-3 font-serif text-[1.85rem] leading-none text-[#101f55]">{c.visionTitle}</h2>
            <p className={copy}>{c.vision}</p>
          </section>
          <section className={`border-t pt-6 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7 ${rule}`}>
            <h2 className="mb-3 font-serif text-[1.85rem] leading-none text-[#101f55]">{c.missionTitle}</h2>
            <p className={copy}>{c.mission}</p>
          </section>
        </div>
        <div className="mt-4">
          <SourceLink href={universityOverview}>{c.missionLinkLabel}</SourceLink>
        </div>
      </div>

      <section aria-labelledby="goals">
        <h2 id="goals" className={heading}>{c.goalsHeading}</h2>
        <p className={`mb-4 ${copy}`}>{c.goalsIntro}</p>
        <dl className={ruledList}>
          {c.goals.map(({ goal, objective }, i) => (
            <div
              key={`${goal}-${i}`}
              className="grid gap-1.5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:gap-6"
            >
              <dt className="font-semibold text-[#101f55]">{goal}</dt>
              <dd className={copy}>{objective}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <SourceLink href={universityStrategicPlan}>{c.goalsLinkLabel}</SourceLink>
        </div>
      </section>

      <UniversityValues content={v} />
      <GraduateAttributes content={v} />
    </>
  );
}

export async function Accreditation() {
  const [c, r] = await Promise.all([
    getSiteContent("about-accreditation"),
    getSiteContent("about-recognitions"),
  ]);

  return (
    <>
      <section aria-labelledby="clark-records">
        <h2 id="clark-records" className={`${heading} scroll-mt-6`}>{c.recordsHeading}</h2>
        <ul className={ruledList}>
          {c.records.map(({ category, title, description, href, link }, i) => (
            <li key={`${title}-${i}`} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-3 py-5 sm:gap-4 sm:py-6">
              <AboutIcon name="file" className="mt-1 size-5 text-[#24477b]" />
              <div>
                <p className="mb-1 text-xs font-semibold text-[#24477b]">{category}</p>
                <h3 className="font-serif text-2xl leading-tight text-[#101f55]">{title}</h3>
                <p className={`mt-2 ${copy}`}>{description}</p>
                {href && (
                  <div className="mt-2">
                    <SourceLink href={href}>{link || "Read more"}</SourceLink>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="verify-program">
        <h2 id="verify-program" className={heading}>{c.verifyHeading}</h2>
        <dl className="grid gap-5 sm:grid-cols-2 sm:gap-7">
          {c.verifyItems.map(({ title, text }, i) => (
            <div key={`${title}-${i}`}>
              <dt className="font-semibold text-[#101f55]">{title}</dt>
              <dd className={`mt-1 ${copy}`}>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 border-l-2 border-[#bd8b17] bg-[#f1eee4] px-4 py-4 sm:px-5">
          <p className={`mb-2 ${copy}`}>{c.contactText}</p>
          <SourceLink href={campusContact}>{c.contactLinkLabel}</SourceLink>
        </div>
        <p className={`mt-5 ${copy}`}>{c.qualityText}</p>
        <div className="mt-2">
          <SourceLink href={qualityManagement}>{c.qualityLinkLabel}</SourceLink>
        </div>
      </section>
      <UniversityRecognitions content={r} />
    </>
  );
}

export async function CampusTour() {
  const c = await getSiteContent("about-tour");
  const tel = telHref(c.phone);

  return (
    <>
      <TourVideo heading={c.tourHeading} videoId={c.tourVideoId} />
      <CampusGallery heading={c.galleryHeading} photos={c.photos} />
      <section id="visit" aria-labelledby="plan-visit">
        <h2 id="plan-visit" className={heading}>{c.visitHeading}</h2>
        <div className={`grid gap-5 border-y py-5 sm:grid-cols-2 sm:gap-7 sm:py-6 ${rule}`}>
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-[#101f55]">
              <AboutIcon name="pin" className="size-4 shrink-0" />
              {c.addressTitle}
            </h3>
            <address className={`mt-2 not-italic ${copy}`}>
              {c.address.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  {line}
                </Fragment>
              ))}
            </address>
            <div className="mt-3">
              <SourceLink href={campusMap}>{c.directionsLabel}</SourceLink>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-[#101f55]">{c.officeTitle}</h3>
            <p className={`mt-2 ${copy}`}>
              {c.officeHours}
              {tel && (
                <>
                  <br />
                  <a href={tel} className={sourceLink}>{c.phone}</a>
                </>
              )}
              {c.email && (
                <>
                  <br />
                  <a href={`mailto:${c.email}`} className={`break-all ${sourceLink}`}>{c.email}</a>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          <SourceLink href={campusContact}>{c.visitLinkLabel}</SourceLink>
          <Link href="/academics" className={sourceLink}>
            {c.programsLinkLabel}
            <AboutIcon name="arrow-right" className="size-3.5 shrink-0" />
          </Link>
        </div>
      </section>
    </>
  );
}
