"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const links = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/cms", label: "Stories" },
  { href: "/admin/site", label: "Website" },
  { href: "/admin/programs", label: "Programs" },
  { href: "/admin/media", label: "Photos" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/account", label: "Account" },
  { href: "/admin/users", label: "Staff", administrator: true },
  { href: "/admin/settings", label: "Settings", administrator: true },
] as const;

type NavLink = (typeof links)[number];

/** These sit under their own heading at the bottom of the phone menu. */
const ACCOUNT_LINKS = new Set<string>([
  "/admin/account",
  "/admin/users",
  "/admin/settings",
]);

function isActive(pathname: string, l: NavLink) {
  const exact = "exact" in l && l.exact;
  return exact
    ? pathname === l.href
    : pathname === l.href || pathname.startsWith(`${l.href}/`);
}

function Icon({
  d,
  size = 20,
  className = "",
}: {
  d: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

/** The phone menu: a full-screen panel, the same style as the website's menu. */
function PhoneMenu({
  id,
  open,
  pathname,
  mainLinks,
  accountLinks,
  footer,
  onClose,
}: {
  id: string;
  open: boolean;
  pathname: string;
  mainLinks: NavLink[];
  accountLinks: NavLink[];
  footer?: ReactNode;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const item = (l: NavLink) => {
    const active = isActive(pathname, l);
    return (
      <li key={l.href} className="border-b border-line">
        <Link
          href={l.href}
          onClick={onClose}
          aria-current={active ? "page" : undefined}
          className={`flex items-center justify-between gap-3 py-4 text-[1.05rem] transition-colors active:bg-mist ${
            active
              ? "-mx-5 border-l-4 border-gold bg-mist px-4 font-extrabold text-navy"
              : "font-semibold text-navy"
          }`}
        >
          <span className="min-w-0">{l.label}</span>
          <Icon d="M5 12h14M13 6l6 6-6 6" className="shrink-0 text-royal" />
        </Link>
      </li>
    );
  };

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Publishing menu"
      className={[
        "fixed inset-0 z-[70] flex flex-col bg-white md:hidden",
        "transition-[opacity,visibility] duration-[280ms] ease-out motion-reduce:transition-none",
        open ? "visible opacity-100" : "invisible opacity-0",
      ].join(" ")}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-3">
        <Link
          href="/admin"
          onClick={onClose}
          aria-label="NU Clark publishing home"
          className="flex min-w-0 items-center gap-3"
        >
          <Image
            src="/nu-clark-logo.png"
            alt="NU Clark"
            width={1122}
            height={260}
            className="h-8 w-auto"
          />
          <span className="rounded-full bg-gold/25 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy">
            Easy publish
          </span>
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-navy transition-colors active:bg-mist hover:bg-mist"
        >
          <Icon d="M6 6l12 12M18 6L6 18" size={22} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
        <ul className="py-1">{mainLinks.map(item)}</ul>

        {accountLinks.length > 0 ? (
          <>
            <p className="pb-1 pt-8 text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Account and settings
            </p>
            <ul className="pb-6">{accountLinks.map(item)}</ul>
          </>
        ) : null}
      </div>

      {footer ? (
        <div className="shrink-0 border-t border-line bg-mist/50 px-5 py-4">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export function AdminNav({
  isAdministrator,
  footer,
}: {
  isAdministrator: boolean;
  /** Shown at the bottom of the phone menu (your email, Live site, Sign out). */
  footer?: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shown = links.filter(
    (l) => !("administrator" in l && l.administrator) || isAdministrator,
  );
  const mainLinks = shown.filter((l) => !ACCOUNT_LINKS.has(l.href));
  const accountLinks = shown.filter((l) => ACCOUNT_LINKS.has(l.href));

  // Close the phone menu when you go to another page
  useEffect(() => {
    setVisible(false);
    setMounted(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // The page behind does not scroll while the menu is open
  useEffect(() => {
    if (!mounted) return;
    const { overflow, touchAction } = document.body.style;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.touchAction = touchAction;
    };
  }, [mounted]);

  function openMenu() {
    if (timer.current) clearTimeout(timer.current);
    setMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
  }

  function closeMenu() {
    setVisible(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setMounted(false);
      buttonRef.current?.focus();
    }, 280);
  }

  return (
    <nav
      aria-label="Content desk"
      className="flex flex-1 items-center justify-end md:justify-center"
    >
      <ul className="hidden flex-wrap items-center justify-center gap-1 md:flex">
        {shown.map((l) => {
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

      <button
        ref={buttonRef}
        type="button"
        onClick={() => (visible ? closeMenu() : openMenu())}
        aria-expanded={visible}
        aria-controls={menuId}
        aria-label={visible ? "Close menu" : "Open menu"}
        className="flex h-10 w-10 items-center justify-center rounded-lg text-navy transition-colors active:bg-mist hover:bg-mist md:hidden"
      >
        {visible ? (
          <Icon d="M6 6l12 12M18 6L6 18" size={22} />
        ) : (
          <Icon d="M4 7h16M4 12h16M4 17h16" size={22} />
        )}
      </button>

      {mounted &&
        createPortal(
          <PhoneMenu
            id={menuId}
            open={visible}
            pathname={pathname}
            mainLinks={[...mainLinks]}
            accountLinks={[...accountLinks]}
            footer={footer}
            onClose={closeMenu}
          />,
          document.body,
        )}
    </nav>
  );
}
