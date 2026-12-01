import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { AdminShell } from "@/components/admin/AdminShell";
import { getStaffSession } from "@/lib/auth/rbac";
import { hasSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s · NU Clark Admin",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerStore = await headers();
  const pathname = headerStore.get("x-pathname") ?? "";
  const isLogin = pathname === "/admin/login";
  const isSetup = pathname === "/admin/setup";

  // Never advertise the CMS to the public site when backend is offline.
  if (!hasSupabaseConfig() && !isSetup) {
    notFound();
  }

  if (isSetup) {
    return children;
  }

  if (isLogin) {
    const session = await getStaffSession();
    if (session) redirect("/admin");
    return children;
  }

  const session = await getStaffSession();
  // Students / random visitors / signed-in non-staff → identical 404.
  if (!session) {
    notFound();
  }

  return <AdminShell session={session}>{children}</AdminShell>;
}
