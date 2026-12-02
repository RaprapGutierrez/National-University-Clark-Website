import type { Metadata } from "next";
import { CmsManager } from "@/components/admin/CmsManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Stories",
};

export default function AdminCmsPage() {
  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker="Stories"
        title="Tell the campus story"
        text="Four simple steps: choose what you are posting, write it, add a photo if you want, then publish when it is ready."
      />
      <AdminFrame>
        <CmsManager />
      </AdminFrame>
    </div>
  );
}
