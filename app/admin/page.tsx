import Link from "next/link";
import type { Metadata } from "next";
import { DeskExtras } from "@/components/admin/DeskExtras";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";
import { getStaffSession } from "@/lib/auth/rbac";
import { publicPathForEntry } from "@/lib/cms/paths";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard",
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
        .limit(8),
    ]);

  const stats = [
    { label: "Stories", value: entries ?? 0, href: "/admin/cms" },
    { label: "Photos", value: media ?? 0, href: "/admin/media" },
    ...(session?.isAdministrator
      ? [{ label: "Staff", value: staff ?? 0, href: "/admin/users" }]
      : []),
  ];

  const actions = [
    { href: "/admin/cms", label: "Write a story" },
    { href: "/admin/media", label: "Upload a photo" },
    { href: "/admin/comments", label: "Review comments" },
    { href: "/admin/site", label: "Edit website" },
    ...(session?.isAdministrator
      ? [
          { href: "/admin/users", label: "Manage staff" },
          { href: "/admin/settings", label: "Site settings" },
        ]
      : []),
  ];

  return (
    <AdminFrame>
      <AdminPageHeader
        kicker="Overview"
        title="Dashboard"
        text={`Welcome${session?.email ? `, ${session.email}` : ""}. Write, upload, and publish when ready.`}
      />

      {/* At a Glance */}
      <section className="admin-fade mb-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-royal">
            At a Glance
          </h2>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-bold text-royal hover:text-navy"
          >
            View live site →
          </a>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => (
            <Link
              key={stat.href}
              href={stat.href}
              className="group rounded-xl border border-line bg-white px-5 py-4 shadow-sm transition hover:border-royal/30 hover:shadow"
            >
              <p className="text-3xl font-extrabold tabular-nums text-navy group-hover:text-royal">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate">{stat.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick actions */}
      <section className="admin-fade mb-8 rounded-xl border border-line bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-royal">
          Quick actions
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {actions.map((action, i) => (
            <li key={action.href}>
              <Link
                href={action.href}
                className={
                  i === 0
                    ? "flex h-full items-center justify-center rounded-md bg-gold px-3.5 py-2.5 text-sm font-extrabold text-navy transition hover:bg-[#ffd84a]"
                    : "flex h-full items-center justify-center rounded-md border border-navy/12 bg-mist/60 px-3.5 py-2.5 text-sm font-bold text-navy transition hover:border-navy/25 hover:bg-mist"
                }
              >
                {action.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Recent stories */}
      <section className="admin-fade mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-royal">
            Recent stories
          </h2>
          <Link
            href="/admin/cms"
            className="text-sm font-bold text-royal hover:text-navy"
          >
            All stories →
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
          {(recent ?? []).length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate">
              No stories yet.{" "}
              <Link href="/admin/cms" className="font-bold text-royal">
                Write your first draft
              </Link>
              .
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-mist/70 text-[11px] font-bold uppercase tracking-wider text-slate">
                <tr>
                  <th className="px-4 py-3 font-bold">Title</th>
                  <th className="hidden px-4 py-3 font-bold sm:table-cell">
                    Type
                  </th>
                  <th className="px-4 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {(recent ?? []).map((item: {
                  id: string;
                  title: string;
                  type: string;
                  status: string;
                  slug: string;
                  metadata: unknown;
                  updated_at: string;
                }) => {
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
                      className="border-b border-line last:border-0 hover:bg-mist/40"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={
                            item.status === "published" ? href : "/admin/cms"
                          }
                          className="font-bold text-navy hover:text-royal"
                        >
                          {item.title}
                        </Link>
                      </td>
                      <td className="hidden px-4 py-3 text-slate sm:table-cell">
                        {kind}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            item.status === "published"
                              ? "inline-flex rounded-md bg-navy px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-gold"
                              : "inline-flex rounded-md bg-mist px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate"
                          }
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <DeskExtras />
    </AdminFrame>
  );
}
