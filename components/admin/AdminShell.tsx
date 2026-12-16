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

  const accountActions = (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase transition hover:bg-white/10"
      >
        Live site ↗
      </a>
      <AdminSignOut tone="dark" />
    </div>
  );

  const phoneFooter = (
    <div className="space-y-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-white">
          {session.email ?? "Staff"}
        </p>
        <p className="text-[10px] font-bold tracking-[0.14em] text-gold/90 uppercase">
          {roleLabel}
        </p>
      </div>
      {accountActions}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f3f6fb] text-navy">
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col bg-navy text-white lg:flex">
        <Link
          href="/admin"
          className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4 transition hover:bg-white/5"
          aria-label="NU Clark CMS home"
        >
          <Image
            src="/nu-logo.png"
            alt=""
            width={40}
            height={48}
            priority
            className="h-10 w-auto shrink-0 drop-shadow-sm"
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-extrabold tracking-tight text-white">
              NU Clark
            </span>
            <span className="mt-0.5 block text-[10px] font-bold tracking-[0.16em] text-gold uppercase">
              CMS
            </span>
          </span>
        </Link>

        <AdminSidebarNav isAdministrator={session.isAdministrator} />

        <div className="mt-auto space-y-3 border-t border-white/10 px-3.5 py-3.5">
          <div className="min-w-0 px-0.5">
            <p className="truncate text-[12px] font-semibold text-white/80">
              {session.email ?? "Staff"}
            </p>
            <p className="mt-0.5 text-[10px] font-bold tracking-[0.14em] text-gold/80 uppercase">
              {roleLabel}
            </p>
          </div>
          {accountActions}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-12 items-center gap-3 border-b border-[#d5dceb]/80 bg-white/95 px-3 backdrop-blur-sm sm:px-5">
          <AdminMobileNav
            isAdministrator={session.isAdministrator}
            footer={phoneFooter}
          />
          <AdminTopTitle />

          <div className="ml-auto flex items-center gap-2 sm:gap-2.5 lg:hidden">
            <div className="hidden text-right md:block">
              <p className="max-w-[14rem] truncate text-xs font-bold text-navy">
                {session.email ?? "Staff"}
              </p>
              <p className="text-[10px] font-bold tracking-[0.12em] text-slate uppercase">
                {roleLabel}
              </p>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-lg border border-[#d5dceb] bg-white px-2.5 py-1 text-[11px] font-bold text-navy transition hover:border-navy/25 hover:bg-mist sm:inline-flex"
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
