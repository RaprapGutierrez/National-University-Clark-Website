import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { DeskExtras } from "@/components/admin/DeskExtras";
import { AdminFrame } from "@/components/admin/ui";
import { Dots } from "@/components/Shapes";
import { getStaffSession } from "@/lib/auth/rbac";
import { publicPathForEntry } from "@/lib/cms/paths";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Home",
};

export default async function AdminDashboardPage() {
  const session = await getStaffSession();
  const supabase = await createClient();

  const [{ count: entries }, { count: media }, { count: staff }, { data: recent }] =
    await Promise.all([
      supabase.from("cms_entries").select("*", { count: "exact", head: true }),
      supabase.from("media_assets").select("*", { count: "exact", head: true }),
      supabase.from("user_roles").select("*", { count: "exact", head: true }),
      supabase
        .from("cms_entries")
        .select("id, title, type, status, slug, metadata, updated_at")
        .order("updated_at", { ascending: false })
        .limit(5),
    ]);

  const tools = [
    {
      href: "/admin/cms",
      title: "Stories",
      subtitle: "News, events, research",
      body: "Write a draft, pick a category and photo, then publish when ready.",
      meta: `${entries ?? 0} stories`,
      cta: "Write or edit",
      image: "/about/hero/campus-02.jpg",
    },
    {
      href: "/admin/media",
      title: "Photos",
      subtitle: "Upload pictures",
      body: "Upload a photo, then attach it while writing a story.",
      meta: `${media ?? 0} photos`,
      cta: "Upload a photo",
      image: "/community/cover.jpg",
    },
    {
      href: "/admin/comments",
      title: "Comments",
      subtitle: "Moderate visitors",
      body: "Approve or reject comments posted on published stories.",
      meta: "Editor desk",
      cta: "Review comments",
      image: "/careers/campus-01.jpg",
    },
    session?.isAdministrator
      ? {
          href: "/admin/users",
          title: "Staff",
          subtitle: "Invite Editors",
          body: "Administrators invite Editors who write and publish.",
          meta: `${staff ?? 0} people`,
          cta: "Manage staff",
          image: "/community/cover.jpg",
        }
      : null,
    session?.isAdministrator
      ? {
          href: "/admin/settings",
          title: "Settings",
          subtitle: "Site options",
          body: "Comment hold and public contact hints for the whole site.",
          meta: "Administrator",
          cta: "Open settings",
          image: "/about/hero/campus-02.jpg",
        }
      : null,
  ].filter(Boolean) as Array<{
    href: string;
    title: string;
    subtitle: string;
    body: string;
    meta: string;
    cta: string;
    image: string;
  }>;

  const destinations = [
    {
      href: "/news",
      label: "News",
      path: "/news",
      text: "News stories you publish show up here.",
    },
    {
      href: "/student-life/events",
      label: "Events",
      path: "/student-life/events",
      text: "Campus events appear on the calendar.",
    },
    {
      href: "/academics",
      label: "Campus pages",
      path: "/academics and more",
      text: "Page updates can refresh school and section pages.",
    },
  ];

  return (
    <div>
      {/* Homepage-style hero — one composition */}
      <div
        className="relative -mb-8 bg-gold sm:-mb-10"
        style={{
          clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), 0 100%)",
        }}
      >
        <header
          className="relative isolate overflow-hidden bg-navy pb-16 text-white sm:pb-20"
          style={{
            clipPath:
              "polygon(0 0, 100% 0, 100% calc(100% - 40px), 0 calc(100% - 10px))",
          }}
        >
          <svg
            aria-hidden
            viewBox="0 0 2400 600"
            preserveAspectRatio="xMaxYMid slice"
            className="pointer-events-none absolute inset-0 -z-10 hidden h-full w-full select-none lg:block"
          >
            <polygon
              points="1900,0 2400,0 2400,600 1640,600"
              className="fill-royal"
              fillOpacity="0.33"
            />
            <polygon
              points="2400,0 1990,0 2400,360"
              fill="#f5a000"
              fillOpacity="0.94"
            />
            <polygon
              points="2230,0 2310,0 2090,600 2010,600"
              className="fill-gold"
            />
            <polygon
              points="2400,600 2180,600 2400,400"
              className="fill-gold"
            />
          </svg>

          <span
            aria-hidden
            className="pointer-events-none absolute -left-24 top-40 -z-10 h-64 w-64 rounded-full border-[24px] border-gold/10"
          />
          <Dots className="absolute bottom-20 left-6 -z-10 hidden text-white/15 md:block" />

          <AdminFrame>
            <div className="admin-fade grid items-center gap-8 pt-8 sm:pt-10 lg:grid-cols-2 lg:gap-10 lg:pt-12">
              <div>
                <p className="inline-block rounded-full bg-gold/15 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
                  National University Clark
                </p>
                <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                  Your campus{" "}
                  <span className="relative inline-block text-gold">
                    publishing desk
                    <span
                      aria-hidden
                      className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-gold/40"
                    />
                  </span>
                </h1>
                <p className="mt-4 max-w-xl text-base text-white/90">
                  Welcome, {session?.email ?? "staff"}. Write news or events,
                  upload photos, and publish when ready — no technical steps
                  required.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/admin/cms"
                    className="rounded-full bg-gold px-6 py-3 text-center font-bold text-navy shadow-lg shadow-black/20 transition hover:-translate-y-0.5"
                  >
                    Write a story
                  </Link>
                  <Link
                    href="/admin/media"
                    className="rounded-full px-6 py-3 text-center font-bold text-white ring-2 ring-white/70 transition hover:bg-white/10"
                  >
                    Upload a photo
                  </Link>
                </div>
              </div>

              <div className="admin-fade-delay relative mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none">
                <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-navy/70 shadow-2xl ring-4 ring-white/25">
                  <Image
                    src="/nu-clark-building.jpg"
                    alt="NU Clark campus"
                    fill
                    priority
                    className="object-cover"
                    sizes="(min-width: 1024px) 540px, 100vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent px-5 py-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">
                      Live campus site
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white/90">
                      What you publish appears on this website
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </AdminFrame>
        </header>
      </div>

      {/* Portal-style tool cards — same rhythm as homepage NU Quest / NUIS / Bills */}
      <AdminFrame>
        <div className="admin-fade-delay relative z-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {tools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-28 overflow-hidden bg-mist">
                <Image
                  src={tool.image}
                  alt=""
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent"
                />
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold leading-snug text-navy">
                      {tool.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate">{tool.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-royal">
                    {tool.meta}
                  </span>
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-slate">
                  {tool.body}
                </p>
                <span className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md bg-navy px-5 py-2 text-xs font-bold uppercase tracking-[0.06em] text-white transition group-hover:bg-royal">
                  {tool.cta}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Destinations — soft bordered steps, not stacked image boxes */}
        <section className="admin-fade-delay-2 relative mt-14 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-sm sm:mt-16 sm:p-10">
          <span
            aria-hidden
            className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full bg-gold/20"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rotate-45 bg-royal/10"
          />

          <div className="relative">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
              On the website
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
              Where published stories appear
            </h2>
            <div className="mt-3 flex items-center gap-2">
              <span className="h-1.5 w-16 rounded-full bg-gold" />
              <span className="h-1.5 w-3 rounded-full bg-gold/50" />
            </div>
            <p className="mt-3 max-w-2xl text-sm text-slate">
              After you publish, visitors can read the story on these pages.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {destinations.map((d, i) => (
                <a
                  key={d.href}
                  href={d.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block h-full rounded-2xl border-l-4 border-gold bg-mist p-6 ring-1 ring-line transition hover:-translate-y-1 hover:shadow-md"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-lg font-extrabold text-navy shadow-md">
                    {i + 1}
                  </span>
                  <b className="mt-4 block text-lg text-navy group-hover:text-royal">
                    {d.label}
                  </b>
                  <span className="mt-1 block text-sm font-semibold text-royal">
                    {d.path}
                  </span>
                  <span className="mt-2 block text-sm text-slate">{d.text}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Recent activity */}
        <section className="admin-fade-delay-2 relative mt-14 pb-4 sm:mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
                Recent work
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-navy">
                Latest stories
              </h2>
              <div className="mt-3 flex items-center gap-2">
                <span className="h-1.5 w-16 rounded-full bg-gold" />
                <span className="h-1.5 w-3 rounded-full bg-gold/50" />
              </div>
            </div>
            <Link
              href="/admin/cms"
              className="rounded-full bg-navy px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-royal"
            >
              All stories
            </Link>
          </div>

          <ul className="space-y-3">
            {(recent ?? []).length === 0 ? (
              <li className="rounded-2xl border border-line bg-white px-5 py-6 text-sm text-slate shadow-sm">
                No stories yet. Open Stories and write your first draft.
              </li>
            ) : (
              (recent ?? []).map((item) => {
                const href = publicPathForEntry(
                  item.type,
                  item.slug,
                  item.metadata,
                );
                const kind =
                  item.type === "event"
                    ? "Event"
                    : item.type === "page" || item.type === "block_page"
                      ? "Page"
                      : "News";
                const status =
                  item.status === "published"
                    ? "Live"
                    : item.status === "archived"
                      ? "Archived"
                      : "Draft";
                return (
                  <li key={item.id}>
                    <Link
                      href={
                        item.status === "published" ? href : "/admin/cms"
                      }
                      className="group flex items-center gap-4 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:px-5"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist text-[10px] font-extrabold uppercase tracking-wider text-royal">
                        {kind.slice(0, 3)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-extrabold text-navy group-hover:text-royal">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-semibold text-slate">
                          {kind}
                          {item.status === "published" ? " · On website" : ""}
                        </span>
                      </span>
                      <span
                        className={
                          item.status === "published"
                            ? "shrink-0 rounded-full bg-navy px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-gold"
                            : "shrink-0 rounded-full bg-mist px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate"
                        }
                      >
                        {status}
                      </span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <DeskExtras />
      </AdminFrame>
    </div>
  );
}
