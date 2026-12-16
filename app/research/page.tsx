import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AcademicsBanner from "@/components/AcademicsBanner";
import EmptyState from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import FeaturedLead from "@/components/news/FeaturedLead";
import PhotoBoard from "@/components/news/PhotoBoard";
import { getSiteContent } from "@/lib/cms/site-content";
import { parseLinkLines, slugify } from "@/lib/cms/research-text";
import { getPublishedResearch } from "@/lib/cms/public";
import {
  researchUpdates as staticUpdates,
  type Researcher,
} from "@/lib/research";
import { sections } from "@/lib/site";
import { toTeaser } from "@/lib/story";

export const metadata: Metadata = {
  title: "Research | NU Clark",
  description:
    "Meet the researchers of National University Clark and follow the latest research news and updates from the NU Clark Research Office.",
};

const crumbs = [{ label: "Home", href: "/" }, { label: "Research" }];

export default async function ResearchPage() {
  const [office, people, researchUpdates] = await Promise.all([
    getSiteContent("research-office"),
    getSiteContent("research-researchers"),
    getPublishedResearch(staticUpdates),
  ]);
  const RESEARCH_EMAIL = office.email;
  const RESEARCH_OFFICE_FACEBOOK_URL = office.facebookUrl;

  // Same shape the page already uses, now filled from the CMS
  const usedSlugs = new Set<string>();
  const researchers: Researcher[] = people.researchers.map((r, i) => {
    let slug =
      r.slug || slugify(r.name.replace(/,.*$/, "")) || `researcher-${i + 1}`;
    if (usedSlugs.has(slug)) slug = `${slug}-${i + 1}`;
    usedSlugs.add(slug);
    return {
      slug,
      name: r.name,
      title: r.title || undefined,
      department: r.department || undefined,
      school: r.school || undefined,
      bio: r.bio || undefined,
      photo: r.photo || undefined,
      links: parseLinkLines(r.links),
    };
  });

  const academics = sections.find((s) => s.slug === "academics");
  const schools = (academics?.pages ?? []).filter(
    (p) => p.slug !== "office-of-the-academic-director",
  );

  const known = new Set(schools.map((s) => s.slug));
  const groups = [
    ...schools.map((school) => ({
      key: school.slug,
      title: school.title,
      short:
        school.slug === "senior-high-school"
          ? "SHS"
          : school.slug === "hospitality"
            ? "Health"
            : school.slug.toUpperCase(),
      people: researchers.filter((r) => r.school === school.slug),
    })),
    {
      key: "other",
      title: "Other faculty",
      short: "Other",
      people: researchers.filter((r) => !r.school || !known.has(r.school)),
    },
  ].filter((g) => g.people.length > 0);

  const [latest, ...older] = researchUpdates;
  const boardPosts = older.length > 0 ? older : researchUpdates;

  return (
    <>
      <AcademicsBanner
        title="Research"
        subtitle={office.subtitle}
        label="Research Office"
        crumbs={crumbs}
        showRule
        image={{
          src: "/research/wuri-conference/wuri-conference-01.jpg",
          alt: "NU Clark Research Office at a conference",
        }}
      />

      <main className="overflow-x-clip pb-20">
        <nav
          aria-label="On this page"
          className="border-b border-line bg-white"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 py-3 sm:px-5">
            {[
              { href: "#updates", label: "Updates" },
              { href: "#researchers", label: "Researchers" },
              { href: "#collaborate", label: "Collaborate" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full bg-[#f3f0e6] px-3.5 py-1.5 text-xs font-bold tracking-[0.08em] text-navy uppercase transition hover:bg-navy hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>

        {latest && (
          <FeaturedLead story={toTeaser(latest)} editKind="research" />
        )}

        <section
          id="updates"
          className="scroll-mt-[var(--site-header-offset)] bg-[#faf9f5]"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-5 sm:py-16">
            {researchUpdates.length === 0 ? (
              <EmptyState
                title="No updates yet"
                text="Research Office posts will appear here."
              />
            ) : (
              <PhotoBoard
                posts={boardPosts}
                heading="Updates"
                kicker="Research Office"
                editKind="research"
              />
            )}
          </div>
        </section>

        <section
          id="researchers"
          className="scroll-mt-[var(--site-header-offset)] bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-5 sm:py-16">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] text-royal uppercase">
                  Roster · {researchers.length}
                </p>
                <h2 className="mt-1 font-serif text-3xl tracking-tight text-navy sm:text-4xl">
                  Researchers
                </h2>
                <span
                  aria-hidden="true"
                  className="mt-3 block h-1 w-14 rounded-full bg-gold"
                />
              </div>
              <a
                href={RESEARCH_OFFICE_FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-navy uppercase underline-offset-4 hover:underline"
              >
                Research Office Facebook
                <Icon name="external" className="size-3.5" />
              </a>
            </div>

            {groups.length === 0 ? (
              <EmptyState
                title="Roster coming soon"
                text="Faculty researchers will be listed here."
              />
            ) : (
              <div className="space-y-10">
                {groups.map((g) => (
                  <div key={g.key}>
                    <h3 className="mb-4 text-[11px] font-bold tracking-[0.2em] text-royal uppercase">
                      {g.short} · {g.title}
                    </h3>
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {g.people.map((person) => {
                        const initials = person.name
                          .replace(/,.*$/, "")
                          .split(" ")
                          .filter(Boolean)
                          .map((w) => w[0])
                          .filter(
                            (_, i, all) => i === 0 || i === all.length - 1,
                          )
                          .join("")
                          .toUpperCase();
                        return (
                          <li
                            key={person.slug}
                            id={person.slug}
                            className="flex gap-4 rounded-2xl bg-[#f7f5ef] p-4 ring-1 ring-[#e4dfd2] sm:p-5"
                          >
                            {person.photo ? (
                              <div className="relative size-14 shrink-0 overflow-hidden rounded-full bg-navy sm:size-16">
                                <Image
                                  src={person.photo}
                                  alt={person.name}
                                  fill
                                  sizes="64px"
                                  className="object-cover"
                                />
                              </div>
                            ) : (
                              <span
                                aria-hidden="true"
                                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy font-serif text-sm font-bold text-gold sm:size-16"
                              >
                                {initials}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold leading-snug text-navy">
                                {person.name}
                              </p>
                              {person.title && (
                                <p className="mt-0.5 text-sm text-royal">
                                  {person.title}
                                </p>
                              )}
                              {person.department && (
                                <p className="text-xs text-slate">
                                  {person.department}
                                </p>
                              )}
                              {person.bio && (
                                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate">
                                  {person.bio}
                                </p>
                              )}
                              {person.links && person.links.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-x-3">
                                  {person.links.map((l) => (
                                    <a
                                      key={l.href}
                                      href={l.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.12em] text-royal uppercase underline-offset-4 hover:underline"
                                    >
                                      {l.label}
                                      <Icon
                                        name="external"
                                        className="size-3"
                                      />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          id="collaborate"
          className="relative isolate overflow-hidden bg-navy text-white"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 -right-16 h-56 w-56 rotate-45 bg-gold/90"
          />
          <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[1.2fr_0.8fr] sm:px-5 sm:py-16">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">
                Collaborate
              </p>
              <h2 className="mt-2 font-serif text-3xl tracking-tight sm:text-4xl">
                {office.collaborateTitle}
              </h2>
              <p className="mt-3 max-w-lg text-white/80">
                {office.collaborateText}
              </p>
            </div>
            <div className="flex flex-col justify-end gap-3 sm:items-end">
              <a
                href={`mailto:${RESEARCH_EMAIL}`}
                className="text-sm font-bold text-gold underline-offset-4 hover:underline"
              >
                {RESEARCH_EMAIL}
              </a>
              <a
                href={RESEARCH_OFFICE_FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-white underline-offset-4 hover:underline"
              >
                Facebook page
                <Icon name="external" className="size-3.5" />
              </a>
              <Link
                href="/academics"
                className="text-sm font-bold text-white/70 underline-offset-4 hover:text-white hover:underline"
              >
                Academics
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
