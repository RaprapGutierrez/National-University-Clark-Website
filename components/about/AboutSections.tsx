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
    <div className="space-y-14 sm:space-y-16">
      <section
        aria-labelledby="from-quiapo"
        className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14"
      >
        <div>
          <h2
            id="from-quiapo"
            className="mb-5 font-serif text-[clamp(2.1rem,3.5vw,3.15rem)] leading-[1.05] tracking-tight text-[#101f55]"
          >
            {c.heading}
          </h2>
          {c.paragraphs.map((p, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? `${copy} text-base sm:text-lg`
                  : `mt-4 ${copy}`
              }
            >
              {p}
            </p>
          ))}
          <div className="mt-6">
            <SourceLink href={universityOverview}>
              {c.historyLinkLabel}
            </SourceLink>
          </div>
        </div>

        <figure className="lg:pt-2">
          <div className="relative overflow-hidden rounded-[1.35rem] bg-[#e8e0cc] shadow-[0_24px_48px_-28px_rgba(16,31,85,0.4)] ring-1 ring-[#101f55]/8">
            <Image
              {...founderPortrait}
              width={612}
              height={714}
              sizes="(min-width: 1280px) 420px, (min-width: 1024px) 36vw, min(92vw, 448px)"
              className="h-auto w-full object-cover"
            />
          </div>
          <figcaption
            className={`mt-4 border-l-[3px] border-gold pl-3.5 text-sm ${copy}`}
          >
            {c.portraitCaption}
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="milestones">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <h2 id="milestones" className="font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]">
            {c.milestonesHeading}
          </h2>
          <span
            aria-hidden="true"
            className="h-px min-w-[4rem] flex-1 bg-gradient-to-r from-gold to-transparent"
          />
        </div>
        <ol className="relative space-y-0">
          {c.milestones.map(({ year, title, text, href, link }, i) => (
            <li
              key={`${year}-${i}`}
              className="group relative grid gap-3 border-l-2 border-[#d5dceb] py-5 pl-6 first:pt-0 last:pb-0 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-6 sm:pl-8"
            >
              <span
                aria-hidden="true"
                className="absolute top-6 -left-[5px] size-2.5 rounded-full bg-gold ring-4 ring-[#faf9f5] transition-transform duration-300 group-hover:scale-125 motion-reduce:transform-none sm:top-7"
              />
              <time
                dateTime={year}
                className="font-serif text-3xl leading-none tabular-nums tracking-tight text-navy"
              >
                {year}
              </time>
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-[#101f55]">
                  {title}
                </h3>
                <p className={`mt-1.5 max-w-2xl ${copy}`}>{text}</p>
                {href && (
                  <div className="mt-2.5">
                    <SourceLink href={href}>{link || "Read more"}</SourceLink>
                  </div>
                )}
              </div>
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
      <section aria-labelledby="organization" className="space-y-6">
        <h2 id="organization" className={heading}>
          {c.chartHeading}
        </h2>

        <div className="flex flex-col items-stretch gap-0">
          <div className="flex justify-center sm:justify-start">
            <div className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-[0_14px_32px_-18px_rgba(16,31,85,0.65)]">
              <AboutIcon name="building" className="size-5 shrink-0 text-gold" />
              {c.rootLabel}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="mx-auto flex h-8 w-px justify-center bg-[#2f54b0]/50 sm:mx-0 sm:ml-[2.4rem]"
          />

          <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {c.directors.map(({ role, name, description }, i) => {
              const initials = name
                .split(/\s+/)
                .filter((part) => !/^(dr\.|prof\.|mr\.|ms\.|mrs\.)$/i.test(part))
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase();

              return (
                <li
                  key={`${role}-${i}`}
                  className="relative rounded-2xl bg-white/80 p-5 ring-1 ring-[#d8d4c7]/80 sm:p-6"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-6 h-1 w-10 -translate-y-1/2 rounded-full bg-gold sm:left-7"
                  />
                  <div className="flex items-start gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-navy font-serif text-sm font-bold text-gold">
                      {initials || "NU"}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-[0.14em] text-[#24477b] uppercase">
                        {role}
                      </p>
                      <h3 className="mt-1 font-serif text-xl leading-tight tracking-tight text-[#101f55] sm:text-2xl">
                        {name}
                      </h3>
                      <p className={`mt-2 text-sm ${copy}`}>{description}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {c.chartLinks.map((l, i) => (
            <SourceLink key={`${l.href}-${i}`} href={l.href}>
              {l.label}
            </SourceLink>
          ))}
        </div>
      </section>

      <section aria-labelledby="campus-offices">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="campus-offices"
            className="font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]"
          >
            {c.officesHeading}
          </h2>
          <span
            aria-hidden="true"
            className="h-px min-w-[4rem] flex-1 bg-gradient-to-r from-gold to-transparent"
          />
        </div>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {c.offices.map(({ name, description }, i) => (
            <li
              key={`${name}-${i}`}
              className="border-l-[3px] border-gold/80 pl-4"
            >
              <h3 className="font-semibold text-[#101f55]">{name}</h3>
              <p className={`mt-1 text-sm ${copy}`}>{description}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6">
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
