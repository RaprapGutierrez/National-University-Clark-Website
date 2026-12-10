"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

const links = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/cms", label: "Stories" },
  { href: "/admin/site", label: "Website" },
  { href: "/admin/programs", label: "Programs" },
  { href: "/admin/media", label: "Photos" },
  { href: "/admin/account", label: "Account" },
  { href: "/admin/users", label: "Staff", developer: true },
] as const;

type NavLink = (typeof links)[number];

function isActive(pathname: string, l: NavLink) {
  const exact = "exact" in l && l.exact;
  return exact
    ? pathname === l.href
    : pathname === l.href || pathname.startsWith(`${l.href}/`);
}

export function AdminNav({ isDeveloper }: { isDeveloper: boolean }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const visible = links.filter(
    (l) => !("developer" in l && l.developer) || isDeveloper,
  );
  const current = visible.find((l) => isActive(pathname, l));

  // Close the mobile menu after moving to another page.
  useEffect(() => setOpen(false), [pathname]);

  // Close on a tap outside or on Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <nav
      aria-label="Content desk"
      className="flex flex-1 items-center justify-end md:justify-center"
    >
      {/* Tablet and desktop: one row of pills */}
      <ul className="hidden flex-wrap items-center justify-center gap-1 md:flex">
        {visible.map((l) => {
          const active = isActive(pathname, l);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-3.5 py-2 text-sm transition ${
                  active
                    ? "bg-mist font-extrabold text-navy shadow-sm"
                    : "font-semibold text-navy/65 hover:bg-mist/80 hover:text-navy"
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Phones: a button showing the current page, opening a list */}
      <div ref={wrapRef} className="relative md:hidden">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={menuId}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-mist px-4 py-2 text-sm font-extrabold text-navy shadow-sm"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
          <span className="sr-only">Menu: </span>
          {current?.label ?? "Menu"}
        </button>

        <ul
          id={menuId}
          hidden={!open}
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line bg-white p-1.5 shadow-xl"
        >
          {visible.map((l) => {
            const active = isActive(pathname, l);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-xl px-3.5 text-[15px] transition ${
                    active
                      ? "bg-mist font-extrabold text-navy"
                      : "font-semibold text-navy/75 hover:bg-mist/70 hover:text-navy"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
