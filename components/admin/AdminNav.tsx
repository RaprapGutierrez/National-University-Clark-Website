"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const links = [
  {
    href: "/admin",
    label: "Home",
    exact: true,
    group: "content",
    icon: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z",
  },
  {
    href: "/admin/cms",
    label: "Stories",
    group: "content",
    icon: "M5 4h14v16H5V4Zm3 4h8M8 12h8M8 16h5",
  },
  {
    href: "/admin/media",
    label: "Photos",
    group: "content",
    icon: "M4 5h16v14H4V5Zm3 11 3.5-4.5L14 15l2-2.5L20 16M9 9.5a1.5 1.5 0 1 1 0-.01",
  },
  {
    href: "/admin/comments",
    label: "Comments",
    group: "content",
    icon: "M5 5h14v10H9l-4 4V5Z",
  },
  {
    href: "/admin/site",
    label: "Website",
    group: "site",
    icon: "M4 5h16v14H4V5Zm0 4h16M9 9v10",
  },
  {
    href: "/admin/programs",
    label: "Programs",
    group: "site",
    icon: "M4 19V5h6l2 3h8v11H4Z",
  },
  {
    href: "/admin/menu",
    label: "Menu",
    group: "site",
    icon: "M4 7h16M4 12h10M4 17h14",
  },
  {
    href: "/admin/account",
    label: "Account",
    group: "account",
    icon: "M12 12a4 4 0 1 0-0.01 0ZM5 20a7 7 0 0 1 14 0",
  },
  {
    href: "/admin/users",
    label: "Staff",
    group: "account",
    administrator: true,
    icon: "M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 20a5.5 5.5 0 0 1 9 0M11.5 20a5.5 5.5 0 0 1 9 0",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    group: "account",
    administrator: true,
    icon: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8.2 3.2-.9-1.6 1.1-1.8-1.8-1.8-1.8 1.1-1.6-.9L14.5 4h-2.5l-.7 2.1-1.6.9L8 6.9 6.2 8.7l1.1 1.8-.9 1.6L4 13.5v2.5l2.1.7.9 1.6-1.1 1.8 1.8 1.8 1.8-1.1 1.6.9.7 2.1h2.5l.7-2.1 1.6-.9 1.8 1.1 1.8-1.8-1.1-1.8.9-1.6 2.1-.7v-2.5l-2.1-.7Z",
  },
] as const;

type NavLink = (typeof links)[number];
type NavGroup = "content" | "site" | "account";

const GROUP_LABELS: Record<NavGroup, string> = {
  content: "Content",
  site: "Site",
  account: "Account",
};

const PAGE_TITLES: Array<{ href: string; title: string; exact?: boolean }> = [
  { href: "/admin", title: "Dashboard", exact: true },
  { href: "/admin/cms", title: "Stories" },
  { href: "/admin/site", title: "Website" },
  { href: "/admin/menu", title: "Menu" },
  { href: "/admin/programs", title: "Programs" },
  { href: "/admin/media", title: "Photos" },
  { href: "/admin/comments", title: "Comments" },
  { href: "/admin/account", title: "Account" },
  { href: "/admin/users", title: "Staff" },
  { href: "/admin/settings", title: "Settings" },
];

export function adminPageTitle(pathname: string) {
  for (const item of PAGE_TITLES) {
    if (item.exact) {
      if (pathname === item.href) return item.title;
    } else if (
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`)
    ) {
      return item.title;
    }
  }
  return "Dashboard";
}

function isActive(pathname: string, l: NavLink) {
  const exact = "exact" in l && l.exact;
  return exact
    ? pathname === l.href
    : pathname === l.href || pathname.startsWith(`${l.href}/`);
}

function Icon({
  d,
  size = 18,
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
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

function NavList({
  pathname,
  groups,
  onNavigate,
  tone = "dark",
}: {
  pathname: string;
  groups: Array<{ id: NavGroup; items: NavLink[] }>;
  onNavigate?: () => void;
  tone?: "dark" | "light";
}) {
  const dark = tone === "dark";

  const item = (l: NavLink) => {
    const active = isActive(pathname, l);
    return (
      <li key={l.href}>
        <Link
          href={l.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={[
            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition",
            active
              ? dark
                ? "bg-white/[0.1] font-bold text-white shadow-[inset_3px_0_0_0_#f5c518]"
                : "bg-mist font-bold text-navy shadow-[inset_3px_0_0_0_#f5c518]"
              : dark
                ? "font-medium text-[#c3c4c7] hover:bg-white/[0.06] hover:text-white"
                : "font-medium text-navy/70 hover:bg-mist hover:text-navy",
          ].join(" ")}
        >
          <Icon
            d={l.icon}
            size={17}
            className={
              active
                ? dark
                  ? "text-gold"
                  : "text-royal"
                : dark
                  ? "text-[#8c8f94]"
                  : "text-slate"
            }
          />
          <span className="min-w-0 truncate">{l.label}</span>
        </Link>
      </li>
    );
  };

  const labelTone = dark ? "text-[#8c8f94]" : "text-royal";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 py-2">
      {groups.map((group, index) => (
        <div
          key={group.id}
          className={
            group.id === "account"
              ? `mt-auto border-t pt-3 ${dark ? "border-white/10" : "border-line"}`
              : index === 0
                ? ""
                : ""
          }
        >
          <p
            className={`px-3 pb-1.5 text-[10px] font-bold tracking-[0.14em] uppercase ${labelTone}`}
          >
            {GROUP_LABELS[group.id]}
          </p>
          <ul className="space-y-0.5">{group.items.map(item)}</ul>
        </div>
      ))}
    </div>
  );
}

function MobileDrawer({
  id,
  open,
  pathname,
  groups,
  footer,
  onClose,
}: {
  id: string;
  open: boolean;
  pathname: string;
  groups: Array<{ id: NavGroup; items: NavLink[] }>;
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

  return (
    <div
      className={[
        "fixed inset-0 z-[70] lg:hidden",
        open ? "visible" : "invisible",
      ].join(" ")}
    >
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className={[
          "absolute inset-0 bg-navy/50 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />
      <div
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Admin menu"
        className={[
          "absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] flex-col bg-navy text-white shadow-xl",
          "transition-transform duration-200 ease-out motion-reduce:transition-none",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-3.5">
          <Link
            href="/admin"
            onClick={onClose}
            aria-label="NU Clark CMS home"
            className="flex min-w-0 items-center gap-2.5"
          >
            <Image
              src="/nu-logo.png"
              alt=""
              width={38}
              height={46}
              className="h-8 w-auto shrink-0 drop-shadow-sm"
            />
            <span className="min-w-0 leading-tight">
              <span className="block text-sm font-extrabold text-white">
                NU Clark
              </span>
              <span className="block text-[10px] font-bold tracking-[0.16em] text-gold uppercase">
                CMS
              </span>
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <Icon d="M6 6l12 12M18 6L6 18" size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2">
          <NavList
            pathname={pathname}
            groups={groups}
            onNavigate={onClose}
            tone="dark"
          />
        </div>

        {footer ? (
          <div className="shrink-0 border-t border-white/10 bg-[#191f46] px-4 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function useNavGroups(isAdministrator: boolean) {
  const shown = links.filter(
    (l) => !("administrator" in l && l.administrator) || isAdministrator,
  );
  const order: NavGroup[] = ["content", "site", "account"];
  return order
    .map((id) => ({
      id,
      items: shown.filter((l) => l.group === id) as NavLink[],
    }))
    .filter((g) => g.items.length > 0);
}

/** Vertical sidebar navigation (desktop). */
export function AdminSidebarNav({
  isAdministrator,
}: {
  isAdministrator: boolean;
}) {
  const pathname = usePathname() ?? "";
  const groups = useNavGroups(isAdministrator);

  return (
    <nav aria-label="Admin" className="flex min-h-0 flex-1 flex-col px-2">
      <NavList pathname={pathname} groups={groups} tone="dark" />
    </nav>
  );
}

/** Mobile menu button + left drawer. */
export function AdminMobileNav({
  isAdministrator,
  footer,
}: {
  isAdministrator: boolean;
  footer?: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const groups = useNavGroups(isAdministrator);

  useEffect(() => {
    setVisible(false);
    setMounted(false);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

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
    }, 200);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (visible ? closeMenu() : openMenu())}
        aria-expanded={visible}
        aria-controls={menuId}
        aria-label={visible ? "Close menu" : "Open menu"}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-navy transition hover:bg-mist lg:hidden"
      >
        {visible ? (
          <Icon d="M6 6l12 12M18 6L6 18" size={20} />
        ) : (
          <Icon d="M4 7h16M4 12h16M4 17h16" size={20} />
        )}
      </button>

      {mounted &&
        createPortal(
          <MobileDrawer
            id={menuId}
            open={visible}
            pathname={pathname}
            groups={groups}
            footer={footer}
            onClose={closeMenu}
          />,
          document.body,
        )}
    </>
  );
}

/** Current section label for the top bar. */
export function AdminTopTitle() {
  const pathname = usePathname() ?? "";
  return (
    <h1 className="truncate text-sm font-bold text-navy sm:text-[15px]">
      {adminPageTitle(pathname)}
    </h1>
  );
}
