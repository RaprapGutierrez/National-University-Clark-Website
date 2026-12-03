"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/cms", label: "Stories" },
  { href: "/admin/site", label: "Website" },
  { href: "/admin/programs", label: "Programs" },
  { href: "/admin/media", label: "Photos" },
  { href: "/admin/account", label: "Account" },
  { href: "/admin/users", label: "Staff", developer: true },
] as const;
export function AdminNav({ isDeveloper }: { isDeveloper: boolean }) {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Content desk"
      className="flex flex-1 flex-wrap items-center justify-center gap-1"
    >
      {links
        .filter((l) => !("developer" in l && l.developer) || isDeveloper)
        .map((l) => {
          const exact = "exact" in l && l.exact;
          const active = exact
            ? pathname === l.href
            : pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-sm transition ${
                active
                  ? "bg-mist font-extrabold text-navy shadow-sm"
                  : "font-semibold text-navy/65 hover:bg-mist/80 hover:text-navy"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
    </nav>
  );
}
