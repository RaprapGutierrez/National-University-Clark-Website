import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UsersManager } from "@/components/admin/UsersManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";
import { getStaffSession } from "@/lib/auth/rbac";

export const metadata: Metadata = {
  title: "Staff",
};

export default async function AdminUsersPage() {
  const session = await getStaffSession();
  if (!session?.isDeveloper) {
    redirect("/admin");
  }

  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker="Developer only"
        title="Staff access"
        text="Add teammates who can write and publish. Only developers can change staff access."
      />
      <AdminFrame>
        <UsersManager currentUserId={session.userId} />
      </AdminFrame>
    </div>
  );
}
