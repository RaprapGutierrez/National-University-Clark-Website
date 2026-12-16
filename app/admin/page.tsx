import Link from "next/link";
import type { Metadata } from "next";
import { DeskExtras } from "@/components/admin/DeskExtras";
import { AdminFrame, primaryBtnClass, secondaryBtnClass } from "@/components/admin/ui";
import { getStaffSession } from "@/lib/auth/rbac";
import { publicPathForEntry } from "@/lib/cms/paths";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard",
};

type RecentRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  slug: string;
  metadata: unknown;
  updated_at: string;
};

function formatUpdated(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function AdminDashboardPage() {
  const session = await getStaffSession();
  const supabase = await createClient();

  const [
    { count: entries },
    { count: drafts },
    { count: published },
    { count: media },
    { count: pendingComments },
    { count: staff },
    { data: recent },
  ] = await Promise.all([
    supabase.from("cms_entries").select("*", { count: "exact", head: true }),
    supabase
      .from("cms_entries")
      .select("*", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase
      .from("cms_entries")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("media_assets").select("*", { count: "exact", head: true }),
    supabase
      .from("cms_comments")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("user_roles").select("*", { count: "exact", head: true }),
    supabase
      .from("cms_entries")
      .select("id, title, type, status, slug, metadata, updated_at")
      .order("updated_at", { ascending: false })
      .limit(8),
  ]);

  const stats = [
    {
      label: "Stories",
      value: entries ?? 0,
      href: "/admin/cms",
      hint: `${published ?? 0} live · ${drafts ?? 0} draft`,
    },
    {
      label: "Photos",
      value: media ?? 0,
      href: "/admin/media",
      hint: "Media library",
    },
    {
      label: "Comments",
      value: pendingComments ?? 0,
      href: "/admin/comments",
      hint: pendingComments ? "Awaiting review" : "Inbox clear",
      alert: (pendingComments ?? 0) > 0,
    },
    ...(session?.isAdministrator
      ? [
          {
            label: "Staff",
            value: staff ?? 0,
            href: "/admin/users",
            hint: "People with access",
            alert: false,
          },
        ]
      : []),
  ];

  const flow = [
    {
      step: "1",
      title: "Write",
      text: "Draft a news story or event",
      href: "/admin/cms",
      primary: true,
    },
    {
      step: "2",
      title: "Photo",
      text: "Upload or attach an image",
      href: "/admin/media",
      primary: false,
    },
    {
      step: "3",
      title: "Publish",
      text: "Review and go live on the site",
      href: "/admin/cms",
      primary: false,
    },
  ];

  const shortcuts = [
    { href: "/admin/cms", label: "Stories" },
    { href: "/admin/media", label: "Photos" },
    { href: "/admin/comments", label: "Comments" },
    { href: "/admin/site", label: "Website editor" },
    { href: "/admin/programs", label: "Programs" },
    { href: "/admin/menu", label: "Menu" },
    ...(session?.isAdministrator
      ? [
          { href: "/admin/users", label: "Staff" },
          { href: "/admin/settings", label: "Settings" },
        ]
      : [{ href: "/admin/account", label: "Account" }]),
  ];

  const recentRows = (recent ?? []) as RecentRow[];

  return (
    <AdminFrame>
      <div className="admin-fade mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
            Overview
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate">
            {session?.email ?? "Staff"} · write, upload, then publish.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/cms" className={primaryBtnClass}>
            Write a story
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={secondaryBtnClass}
          >
            Live site ↗
          </a>
        </div>
      </div>

      <section className="admin-fade mb-6 rounded-2xl bg-navy p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-gold uppercase">
              Publishing flow
            </p>
            <h2 className="mt-1 text-lg font-extrabold tracking-tight">
              Write → Photo → Publish
            </h2>
          </div>
          <Link
            href="/admin/cms"
            className="inline-flex items-center rounded-xl bg-gold px-4 py-2 text-sm font-extrabold text-navy transition hover:bg-[#ffd84a]"
          >
            Start writing
          </Link>
        </div>
        <ol className="mt-4 grid gap-2 sm:grid-cols-3">
          {flow.map((item, i) => (
            <li key={item.step} className="relative">
              <Link
                href={item.href}
                className={`flex h-full items-start gap-3 rounded-xl px-3 py-3 transition ${
                  item.primary
                    ? "bg-white/15 ring-1 ring-gold/50 hover:bg-white/20"
                    : "bg-white/8 ring-1 ring-white/10 hover:bg-white/12"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-extrabold text-navy">
                  {item.step}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold text-white">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-white/70">
                    {item.text}
                  </span>
                </span>
              </Link>
              {i < flow.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute top-1/2 -right-1 z-10 hidden -translate-y-1/2 text-gold/80 sm:block"
                >
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <section className="admin-fade mb-6">
        <h2 className="mb-3 text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
          At a glance
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.href + stat.label}
              href={stat.href}
              className="rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-[#d5dceb] transition hover:ring-navy/25"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-extrabold tabular-nums text-navy">
                  {stat.value}
                </p>
                {"alert" in stat && stat.alert ? (
                  <span className="rounded-full bg-gold/30 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-navy uppercase">
                    Review
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm font-bold text-navy">{stat.label}</p>
              <p className="mt-0.5 text-xs text-slate">{stat.hint}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="admin-fade grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
              Recent stories
            </h2>
            <Link
              href="/admin/cms"
              className="text-xs font-bold text-royal hover:text-navy"
            >
              All stories →
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d5dceb]">
            {recentRows.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-bold text-navy">No stories yet</p>
                <p className="mt-1 text-sm text-slate">
                  Start with a draft, add a photo, then publish.
                </p>
                <Link href="/admin/cms" className={`mt-4 ${primaryBtnClass}`}>
                  Write your first draft
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#e4e8f2] bg-[#f7f9fc] text-[11px] font-bold tracking-wider text-slate uppercase">
                  <tr>
                    <th className="px-3 py-2.5 font-bold">Title</th>
                    <th className="hidden px-3 py-2.5 font-bold sm:table-cell">
                      Type
                    </th>
                    <th className="px-3 py-2.5 font-bold">Status</th>
                    <th className="hidden px-3 py-2.5 font-bold md:table-cell">
                      Updated
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentRows.map((item) => {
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
                      <tr
                        key={item.id}
                        className="border-b border-[#e4e8f2] last:border-0 hover:bg-[#f7f9fc]"
                      >
                        <td className="px-3 py-2.5">
                          <Link
                            href={
                              item.status === "published" ? href : "/admin/cms"
                            }
                            className="font-bold text-navy hover:text-royal"
                          >
                            {item.title}
                          </Link>
                        </td>
                        <td className="hidden px-3 py-2.5 text-slate sm:table-cell">
                          {kind}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={
                              item.status === "published"
                                ? "inline-flex rounded-full bg-navy px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-gold uppercase"
                                : "inline-flex rounded-full bg-[#f3f6fb] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-slate uppercase"
                            }
                          >
                            {status}
                          </span>
                        </td>
                        <td className="hidden px-3 py-2.5 text-xs text-slate md:table-cell">
                          {formatUpdated(item.updated_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d5dceb]">
            <h2 className="border-b border-[#e4e8f2] bg-[#f7f9fc] px-3 py-2.5 text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
              Quick links
            </h2>
            <ul className="divide-y divide-[#e4e8f2]">
              {shortcuts.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between px-3 py-2.5 text-sm font-bold text-navy transition hover:bg-[#f7f9fc] hover:text-royal"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden className="text-slate">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {(pendingComments ?? 0) > 0 ? (
            <Link
              href="/admin/comments"
              className="block rounded-2xl bg-gold/15 px-3 py-3 shadow-sm ring-1 ring-gold/40 transition hover:bg-gold/25"
            >
              <p className="text-[11px] font-bold tracking-[0.14em] text-navy uppercase">
                Needs attention
              </p>
              <p className="mt-1 text-sm font-extrabold text-navy">
                {pendingComments} comment
                {(pendingComments ?? 0) === 1 ? "" : "s"} waiting
              </p>
              <p className="mt-0.5 text-xs text-slate">Open moderation →</p>
            </Link>
          ) : null}
        </aside>
      </div>

      <DeskExtras />
    </AdminFrame>
  );
}
