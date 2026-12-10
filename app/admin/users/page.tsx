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
  if (!session?.isAdministrator) {
    redirect("/admin");
  }

  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker={session.isDeveloper ? "Developer" : "Administrator"}
        title="Staff access"
        text={
          session.isDeveloper
            ? "Invite Editors and Administrators. Only developers can grant Developer access."
            : "Invite Editors who can write, publish, and moderate content."
        }
      />
      <AdminFrame>
        <UsersManager
          currentUserId={session.userId}
          isDeveloper={session.isDeveloper}
        />
      </AdminFrame>
    </div>
  );
}
