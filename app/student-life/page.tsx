import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AcademicsBanner from "@/components/AcademicsBanner";
import { Icon } from "@/components/Icon";
import Reveal from "@/components/Reveal";
import SectionTitle from "@/components/SectionTitle";
import { LifePanel } from "@/components/StudentLifeVisual";
import { getSiteContent } from "@/lib/cms/site-content";

export const metadata: Metadata = {
  title: "Student Life | NU Clark",
  description:
    "Organizations, sports, events, and student services — life beyond the classroom at National University Clark.",
};

const crumbs = [{ label: "Home", href: "/" }, { label: "Student Life" }];

export default async function StudentLifePage() {
  const [intro, ways, gallery, cta] = await Promise.all([
    getSiteContent("student-life-intro"),
    getSiteContent("student-life-pathways"),
    getSiteContent("student-life-moments"),
    getSiteContent("student-life-cta"),
  ]);

  const pathways = [
    {
      slug: "organizations",
      title: ways.orgTitle,
      text: ways.orgText,
      cta: ways.orgCta,
    },
    {
      slug: "sports",
      title: ways.sportsTitle,
      text: ways.sportsText,
      cta: ways.sportsCta,
    },
    {
      slug: "events",
      title: ways.eventsTitle,
      text: ways.eventsText,
      cta: ways.eventsCta,
    },
    {
      slug: "services",
      title: ways.servicesTitle,
      text: ways.servicesText,
      cta: ways.servicesCta,
    },
  ];
  const moments = gallery.photos;

  return (
    <>
      <AcademicsBanner
        title="Student Life"
        subtitle={intro.bannerSubtitle}
        label="Campus"
        crumbs={crumbs}
        showRule
        image={{
          src: "/student-1.jpg",
          alt: "NU Clark students together on campus",
        }}
      />

      <main className="relative overflow-x-clip bg-[linear-gradient(180deg,#f7f5ef_0%,#faf9f5_40%,#faf9f5_100%)] pb-16">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 sm:px-5 sm:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-royal uppercase">
              {intro.badge}
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-tight tracking-tight text-navy sm:text-4xl lg:text-[2.75rem]">
              {intro.heading}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate sm:text-lg">
              {intro.text}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#pathways"
                className="rounded-full bg-gold px-6 py-3 text-center text-sm font-bold text-navy transition hover:bg-[#ffda51]"
              >
                {intro.primaryLabel}
              </a>
              <Link
                href="/student-life/organizations"
                className="rounded-full px-6 py-3 text-center text-sm font-bold text-navy ring-1 ring-navy/20 transition hover:bg-white"
              >
                {intro.secondaryLabel}
              </Link>
            </div>
          </div>

          <figure className="relative aspect-[5/4] overflow-hidden rounded-[1.5rem] bg-navy shadow-[0_28px_56px_-28px_rgba(16,31,85,0.5)] ring-1 ring-navy/10 sm:aspect-[4/3]">
            <Image
              src="/student-life-hero.jpg"
              alt="A big group of NU Clark students and staff posing together outside the NU Clark entrance"
              fill
              priority
              sizes="(min-width: 1024px) 48vw, 100vw"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0a1538]/55 to-transparent"
            />
          </figure>
        </section>

        <section
          id="pathways"
          className="mx-auto max-w-6xl scroll-mt-[var(--site-header-offset)] px-4 pt-16 sm:px-5 sm:pt-20"
        >
          <Reveal>
            <SectionTitle
              kicker={ways.kicker}
              title={ways.title}
              text={ways.text}
            />
          </Reveal>

          <div className="grid gap-6 sm:grid-cols-2 sm:gap-7">
            {pathways.map((item, i) => (
              <Reveal key={item.slug} delay={i * 70} className="h-full">
                <Link
                  href={`/student-life/${item.slug}`}
                  id={item.slug}
                  className="group flex h-full scroll-mt-[var(--site-header-offset)] flex-col overflow-hidden rounded-[1.35rem] bg-white/80 ring-1 ring-[#e4dfd2] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_20px_40px_-28px_rgba(16,31,85,0.35)]"
                >
                  <div className="px-4 pt-4 sm:px-5 sm:pt-5">
                    <LifePanel slug={item.slug} index={i} />
                  </div>
                  <div className="flex flex-1 flex-col px-5 pt-2 pb-5 sm:px-6 sm:pb-6">
                    <h3 className="font-serif text-2xl tracking-tight text-navy group-hover:text-royal">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate sm:text-base">
                      {item.text}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-royal">
                      {item.cta}
                      <Icon
                        name="arrow-right"
                        className="size-3.5 transition group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-5 sm:pt-20">
          <Reveal>
            <SectionTitle
              kicker={gallery.kicker}
              title={gallery.title}
              text={gallery.text}
            />
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {moments.map((m, i) => (
              <Reveal key={m.src} delay={i * 50}>
                <figure className="relative aspect-[3/2] overflow-hidden rounded-[1.35rem] bg-navy">
                  <Image
                    src={m.src}
                    alt={m.alt}
                    fill
                    sizes="(min-width: 640px) 45vw, 100vw"
                    unoptimized={m.src.startsWith("http")}
                    className="object-cover object-center transition-transform duration-500 hover:scale-[1.03] motion-reduce:transform-none"
                  />
                </figure>
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal className="mx-auto max-w-6xl px-4 pt-16 sm:px-5 sm:pt-20">
          <section
            data-cms-design-lock=""
            className="relative isolate grid items-center gap-8 overflow-hidden rounded-[1.5rem] bg-navy p-6 text-white sm:p-10 md:grid-cols-[1fr_auto]"
          >
            <svg
              aria-hidden
              viewBox="0 0 400 300"
              preserveAspectRatio="xMaxYMin slice"
              className="pointer-events-none absolute top-0 right-0 -z-10 h-full w-2/3 select-none"
            >
              <polygon
                points="400,0 220,0 400,200"
                fill="#f5a000"
                fillOpacity="0.9"
              />
              <polygon points="400,0 330,0 400,70" className="fill-gold" />
            </svg>

            <div className="text-center md:text-left">
              <p className="text-sm font-bold tracking-[0.2em] text-gold uppercase">
                {cta.kicker}
              </p>
              <h2 className="mt-2 font-serif text-3xl tracking-tight sm:text-4xl">
                {cta.heading}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-white/80 md:mx-0">
                {cta.text}
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href="/student-life/organizations"
                  className="inline-block rounded-full bg-gold px-6 py-3 text-center font-bold text-navy transition hover:bg-[#ffda51]"
                >
                  {cta.primaryLabel}
                </Link>
                <Link
                  href="/student-life/events"
                  className="inline-block rounded-full px-6 py-3 text-center font-bold text-white ring-1 ring-white/50 transition hover:bg-white/10"
                >
                  {cta.secondaryLabel}
                </Link>
              </div>
            </div>

            <div className="relative mx-auto hidden h-40 w-56 overflow-hidden rounded-2xl md:block">
              <Image
                src="/carousel-img-3.jpg"
                alt=""
                fill
                sizes="224px"
                className="object-cover object-center"
              />
            </div>
          </section>
        </Reveal>
      </main>
    </>
  );
}
