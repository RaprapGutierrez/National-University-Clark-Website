import type { Metadata } from "next";
import { AccountManager } from "@/components/admin/AccountManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";
import { getStaffSession } from "@/lib/auth/rbac";

export const metadata: Metadata = {
  title: "Account",
};

export default async function AdminAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ recovery?: string }>;
}) {
  const session = await getStaffSession();
  const params = await searchParams;
  const recovery = params.recovery === "1";

  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker="Account"
        title={recovery ? "Reset complete" : "Your sign-in"}
        text={
          recovery
            ? "Choose a new password to finish resetting your access."
            : "Change your password anytime. If you forget it, use Forgot password on the sign-in page."
        }
      />
      <AdminFrame>
        <AccountManager email={session?.email ?? null} recovery={recovery} />
      </AdminFrame>
    </div>
  );
}
