import Image from "next/image";
import Link from "next/link";
import type { StaffSession } from "@/lib/auth/rbac";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminSignOut } from "@/components/admin/AdminSignOut";

export function AdminShell({
  session,
  children,
}: {
  session: StaffSession;
  children: React.ReactNode;
}) {
  const roleLine = session.roles
    .map((r) => ROLE_LABELS[r])
    .filter(Boolean)
    .join(" · ");

  const roleLabel = session.isDeveloper
    ? "Developer"
    : session.isSuperadmin
      ? "Administrator"
      : "Editor";

  // Shown at the bottom of the phone menu
  const phoneFooter = (
    <div className="space-y-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-navy">
          {session.email ?? "Staff"}
        </p>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-royal">
          {roleLabel}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-full border border-navy/15 bg-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider text-navy"
        >
          Live site ↗
        </a>
        <AdminSignOut />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist text-navy">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(31,47,122,0.08),_transparent_48%),radial-gradient(ellipse_at_bottom_right,_rgba(245,197,24,0.1),_transparent_40%)]" />
      </div>

      <header className="sticky top-0 z-40">
        <div className="bg-[#191f46] text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/75 sm:text-xs">
              National University Clark
              <span className="mx-2 text-gold/80">/</span>
              Publishing
            </p>
            <p className="truncate text-[11px] font-semibold text-gold/90 sm:text-xs">
              {roleLine}
            </p>
          </div>
        </div>

        <div className="border-b border-line bg-white lg:border-0 lg:bg-navy lg:py-3 lg:pt-4">
          <div className="mx-auto max-w-6xl lg:px-5">
            <div className="flex items-center gap-3 bg-white px-3 py-2.5 shadow-sm lg:rounded-2xl lg:px-5 lg:py-3">
              <Link
                href="/admin"
                className="flex shrink-0 items-center gap-3"
                aria-label="NU Clark publishing home"
              >
                <Image
                  src="/nu-clark-logo.png"
                  alt="NU Clark"
                  width={1122}
                  height={260}
                  priority
                  className="h-8 w-auto sm:h-9"
                />
                <span className="hidden rounded-full bg-gold/25 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy sm:inline-flex">
                  Easy publish
                </span>
              </Link>

              <AdminNav
                isAdministrator={session.isAdministrator}
                footer={phoneFooter}
              />

              <div className="ml-auto flex items-center gap-2 sm:gap-3">
                <div className="hidden text-right md:block">
                  <p className="max-w-[12rem] truncate text-sm font-extrabold text-navy">
                    {session.email ?? "Staff"}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-royal">
                    {session.isDeveloper
                      ? "Developer"
                      : session.isSuperadmin
                        ? "Administrator"
                        : "Editor"}
                  </p>
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden rounded-full border border-navy/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-navy transition hover:bg-mist md:inline-flex"
                >
                  Live site
                </a>
                <div className="hidden md:block">
                  <AdminSignOut />
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="relative mt-16 overflow-hidden bg-navy text-white">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-8 top-0 h-28 w-28 rotate-45 bg-gold"
        />
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs sm:px-5">
          <p className="font-semibold text-white/70">
            © {new Date().getFullYear()} National University Clark
          </p>
          <p className="font-extrabold uppercase tracking-[0.14em] text-gold">
            Staff only · Not indexed
          </p>
        </div>
      </footer>
    </div>
  );
}
