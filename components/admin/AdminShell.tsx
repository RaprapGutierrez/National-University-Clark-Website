import Image from "next/image";
import Link from "next/link";
import type { StaffSession } from "@/lib/auth/rbac";
import {
  AdminMobileNav,
  AdminSidebarNav,
  AdminTopTitle,
} from "@/components/admin/AdminNav";
import { AdminSignOut } from "@/components/admin/AdminSignOut";

export function AdminShell({
  session,
  children,
}: {
  session: StaffSession;
  children: React.ReactNode;
}) {
  const roleLabel = session.isDeveloper
    ? "Developer"
    : session.isSuperadmin
      ? "Administrator"
      : "Editor";

  const phoneFooter = (
    <div className="space-y-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-white">
          {session.email ?? "Staff"}
        </p>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gold/90">
          {roleLabel}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white"
        >
          Live site ↗
        </a>
        <AdminSignOut />
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f0f0f1] text-navy">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col bg-[#1d2327] text-white lg:flex">
        <Link
          href="/admin"
          className="flex shrink-0 items-center gap-3 border-b border-white/10 px-3.5 py-3.5 transition hover:bg-white/5"
          aria-label="NU Clark CMS home"
        >
          <Image
            src="/nu-logo.png"
            alt=""
            width={38}
            height={46}
            priority
            className="h-9 w-auto shrink-0 drop-shadow-sm"
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-extrabold tracking-tight text-white">
              NU Clark
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
              CMS
            </span>
          </span>
        </Link>
        <AdminSidebarNav isAdministrator={session.isAdministrator} />
        <div className="mt-auto border-t border-white/10 px-3.5 py-3">
          <p className="truncate text-[11px] font-semibold text-white/55">
            {session.email ?? "Staff"}
          </p>
          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-gold/80">
            {roleLabel}
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-12 items-center gap-3 border-b border-[#c3c4c7] bg-white px-3 shadow-[0_1px_0_rgba(0,0,0,0.04)] sm:px-5">
          <AdminMobileNav
            isAdministrator={session.isAdministrator}
            footer={phoneFooter}
          />
          <AdminTopTitle />

          <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
            <div className="hidden text-right md:block">
              <p className="max-w-[14rem] truncate text-xs font-bold text-navy">
                {session.email ?? "Staff"}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate">
                {roleLabel}
              </p>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded border border-[#c3c4c7] bg-white px-2.5 py-1 text-[11px] font-bold text-navy transition hover:border-navy/30 hover:bg-[#f6f7f7] sm:inline-flex"
            >
              Live site ↗
            </a>
            <div className="hidden sm:block">
              <AdminSignOut />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
