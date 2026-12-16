import Link from "next/link";
import type { Metadata } from "next";
import { DeskExtras } from "@/components/admin/DeskExtras";
import { AdminFrame } from "@/components/admin/ui";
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
    },
    {
      step: "2",
      title: "Photo",
      text: "Upload or attach an image",
      href: "/admin/media",
    },
    {
      step: "3",
      title: "Publish",
      text: "Review and go live on the site",
      href: "/admin/cms",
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
      {/* Compact welcome — top bar already shows “Dashboard” */}
      <div className="admin-fade mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate">
            Overview
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate">
            {session?.email ?? "Staff"} · write, upload, then publish.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/cms"
            className="inline-flex items-center rounded bg-gold px-3.5 py-2 text-sm font-extrabold text-navy transition hover:bg-[#ffd84a]"
          >
            Write a story
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded border border-[#c3c4c7] bg-white px-3.5 py-2 text-sm font-bold text-navy transition hover:bg-[#f6f7f7]"
          >
            Live site ↗
          </a>
        </div>
      </div>

      {/* Publishing flow */}
      <section className="admin-fade mb-5 rounded border border-[#c3c4c7] bg-white p-4 shadow-sm">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate">
          Publishing flow
        </h2>
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">
          {flow.map((item, i) => (
            <li key={item.step} className="relative">
              <Link
                href={item.href}
                className="flex h-full items-start gap-3 rounded border border-[#dcdcde] bg-[#f6f7f7] px-3 py-3 transition hover:border-navy/25 hover:bg-white"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-navy text-xs font-extrabold text-gold">
                  {item.step}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold text-navy">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate">
                    {item.text}
                  </span>
                </span>
              </Link>
              {i < flow.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute -right-1 top-1/2 z-10 hidden -translate-y-1/2 text-slate sm:block"
                >
                  →
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {/* At a Glance */}
      <section className="admin-fade mb-5">
        <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">
          At a Glance
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.href + stat.label}
              href={stat.href}
              className="rounded border border-[#c3c4c7] bg-white px-4 py-3.5 shadow-sm transition hover:border-navy/30"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-extrabold tabular-nums text-navy">
                  {stat.value}
                </p>
                {"alert" in stat && stat.alert ? (
                  <span className="rounded bg-gold/30 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy">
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

      {/* Main + side */}
      <div className="admin-fade grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate">
              Recent stories
            </h2>
            <Link
              href="/admin/cms"
              className="text-xs font-bold text-royal hover:text-navy"
            >
              All stories →
            </Link>
          </div>

          <div className="overflow-hidden rounded border border-[#c3c4c7] bg-white shadow-sm">
            {recentRows.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-bold text-navy">No stories yet</p>
                <p className="mt-1 text-sm text-slate">
                  Start with a draft, add a photo, then publish.
                </p>
                <Link
                  href="/admin/cms"
                  className="mt-4 inline-flex rounded bg-gold px-4 py-2 text-sm font-extrabold text-navy hover:bg-[#ffd84a]"
                >
                  Write your first draft
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#dcdcde] bg-[#f6f7f7] text-[11px] font-bold uppercase tracking-wider text-slate">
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
                        className="border-b border-[#dcdcde] last:border-0 hover:bg-[#f6f7f7]"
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
                                ? "inline-flex rounded bg-navy px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-gold"
                                : "inline-flex rounded bg-[#f0f0f1] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate"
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
          <section className="rounded border border-[#c3c4c7] bg-white shadow-sm">
            <h2 className="border-b border-[#dcdcde] bg-[#f6f7f7] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">
              Quick links
            </h2>
            <ul className="divide-y divide-[#dcdcde]">
              {shortcuts.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between px-3 py-2.5 text-sm font-bold text-navy transition hover:bg-[#f6f7f7] hover:text-royal"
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
              className="block rounded border border-gold/50 bg-gold/15 px-3 py-3 shadow-sm transition hover:bg-gold/25"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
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
