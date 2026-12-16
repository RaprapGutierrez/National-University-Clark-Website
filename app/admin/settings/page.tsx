import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";
import { getStaffSession } from "@/lib/auth/rbac";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const session = await getStaffSession();
  if (!session?.isAdministrator) {
    redirect("/admin");
  }

  return (
    <AdminFrame>
      <AdminPageHeader
        kicker="Administrator"
        title="Site settings"
        text="Public contact details and search hints for the campus site."
      />
      <SettingsManager />
    </AdminFrame>
  );
}
