"use client";

import { usePathname } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import type { ResolvedMenu } from "@/lib/nav-menu";

/**
 * Header/footer visibility must follow the client pathname.
 * Relying on proxy `x-pathname` in the root layout breaks when soft-navigating
 * from /admin → / (Live site), which left the public site without chrome.
 */
export function PathAwareChrome({
  children,
  footer,
  menu,
}: {
  children: React.ReactNode;
  footer: React.ReactNode;
  menu?: ResolvedMenu;
}) {
  const pathname = usePathname();
  const hideChrome =
    pathname.startsWith("/admin") || pathname.startsWith("/auth");

  return (
    <>
      {!hideChrome ? <SiteHeader menu={menu} /> : null}
      {children}
      {!hideChrome ? footer : null}
    </>
  );
}
