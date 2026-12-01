import type { Metadata } from "next";
import AcademicsBanner from "@/components/AcademicsBanner";
import EventCard from "@/components/events/EventCard";
import Reveal from "@/components/Reveal";
import SectionTitle from "@/components/SectionTitle";
import { events, eventStatus, manilaToday, type EventPost } from "@/lib/events";

// Re-check the date every 10 minutes so "Done" and "Happening today" stay correct
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Events | NU Clark Student Life",
  description:
    "Keep up with what's happening at NU Clark, from workshops and assemblies to Christmas celebrations and Paskung KabaleNU.",
};

const crumbs = [
  { label: "Home", href: "/" },
  { label: "Student Life", href: "/student-life" },
  { label: "Events" },
];

// Day-by-day plan shown in the Paskung KabaleNU section. Edit here if dates change.
const paskoDays = [
  {
    iso: "2026-12-01",
    day: "Dec 1",
    items: ["Parol Making Contest", "Bibingka Fest", "PAWSkung Tiangge"],
  },
  {
    iso: "2026-12-02",
    day: "Dec 2",
    items: ["12 Days of Christmas Hunt", "PAWSkung Tiangge"],
  },
  { iso: "2026-12-03", day: "Dec 3", items: ["PAWSkung Tiangge"] },
  {
    iso: "2026-12-04",
    day: "Dec 4",
    items: ["Paskong All-Out", "PAWSkung Tiangge"],
  },
];

const isPasko = (e: EventPost) =>
  e.hashtags?.includes("#PaskungKabaleNU2026") ?? false;

export default function EventsPage() {
  const today = manilaToday();

  // Events that are happening today or still ahead, in the order of lib/events.ts
  const current = events.filter((e) => {
    const s = eventStatus(e, today);
    return s === "today" || s === "upcoming";
  });
  // Everything that is done, plus recaps and highlights
  const past = events.filter((e) => {
    const s = eventStatus(e, today);
    return s === "done" || s === "none";
  });

  const featured =
    current.find((e) => eventStatus(e, today) === "today") ?? current[0];
  const featuredIsToday = featured
    ? eventStatus(featured, today) === "today"
    : false;
  const rest = current.filter((e) => e !== featured);
  const pasko = rest.filter(isPasko);
  const otherUpcoming = rest.filter((e) => !isPasko(e));

  const jumps = [
    featured && { label: "Featured", href: "#featured" },
    pasko.length > 0 && {
      label: "Paskung KabaleNU",
      href: "#paskung-kabalenu",
    },
    otherUpcoming.length > 0 && {
      label: "More upcoming",
      href: "#more-upcoming",
    },
    past.length > 0 && { label: "Past events", href: "#highlights" },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <>
      <AcademicsBanner
        title="Events"
        subtitle="Workshops, assemblies, Christmas on campus, and moments that bring Nationalians together."
        label="Student Life"
        crumbs={crumbs}
      />

      <main className="pb-16">
        {/* Jump links */}
        <nav
          aria-label="On this page"
          className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur"
        >
          <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-5">
            {jumps.map((j) => (
              <li key={j.href} className="shrink-0">
                <a
                  href={j.href}
                  className="inline-flex rounded-full border border-line bg-white px-4 py-1.5 text-sm font-bold text-navy transition hover:border-navy hover:bg-navy hover:text-white"
                >
                  {j.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Featured */}
        {featured && (
          <section
            id="featured"
            className="scroll-mt-16 border-b border-line bg-gradient-to-b from-navy/[0.06] to-transparent"
          >
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-12">
              <SectionTitle
                kicker={featuredIsToday ? "Happening today" : "Coming up"}
                title="Featured event"
                text={
                  featuredIsToday
                    ? "Don't miss what's on campus right now."
                    : "Mark your calendar for what's next."
                }
              />
              <Reveal>
                <EventCard event={featured} featured />
              </Reveal>
            </div>
          </section>
        )}

        {/* Paskung KabaleNU */}
        {pasko.length > 0 && (
          <section
            id="paskung-kabalenu"
            className="scroll-mt-16 bg-navy text-white"
          >
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-5 sm:py-16">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-gold">
                December 1–4, 2026
              </p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Paskung KabaleNU 2026
              </h2>
              <p className="mt-3 max-w-2xl text-white/85">
                Four days of contests, games, and Christmas cheer. Here is the
                plan at a glance.
              </p>

              <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {paskoDays.map(({ iso, day, items }) => {
                  const isToday = iso === today;
                  const isDone = iso < today;
                  return (
                    <li
                      key={iso}
                      className={`border-t-4 p-4 ${
                        isToday
                          ? "border-gold bg-gold/20 ring-2 ring-gold"
                          : isDone
                            ? "border-white/30 bg-white/5 opacity-60"
                            : "border-gold bg-white/10"
                      }`}
                    >
                      <p className="flex items-center justify-between gap-2 text-2xl font-extrabold text-gold">
                        {day}
                        {(isToday || isDone) && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                              isToday
                                ? "bg-gold text-navy"
                                : "bg-white/20 text-white"
                            }`}
                          >
                            {isToday ? "Today" : "Done"}
                          </span>
                        )}
                      </p>
                      <ul className="mt-2 space-y-1 text-sm text-white/90">
                        {items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-10 grid gap-5 lg:grid-cols-2">
                {pasko.map((e, i) => (
                  <Reveal key={e.slug} delay={(i % 2) * 80}>
                    <EventCard event={e} compact />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Other upcoming */}
        {otherUpcoming.length > 0 && (
          <section
            id="more-upcoming"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-5 sm:py-12"
          >
            <SectionTitle
              kicker="Calendar"
              title="More upcoming"
              text="Other programs still ahead."
            />
            <div className="grid gap-5 lg:grid-cols-2">
              {otherUpcoming.map((e, i) => (
                <Reveal key={e.slug} delay={(i % 2) * 80}>
                  <EventCard event={e} compact />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Past */}
        <section
          id="highlights"
          className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-5 sm:py-12"
        >
          <SectionTitle
            kicker="Campus life"
            title="Past events & highlights"
            text="Events that are done, plus recent ceremonies, assemblies, and celebrations at NU Clark."
          />
          <div className="space-y-6">
            {past.map((e, i) => (
              <Reveal key={e.slug} delay={(i % 3) * 60}>
                <EventCard event={e} />
              </Reveal>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
