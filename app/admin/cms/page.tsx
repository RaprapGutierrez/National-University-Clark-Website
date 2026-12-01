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
        title="Write and publish"
        text="Add news or events in plain language. Save a draft while you write, then publish when it is ready for the website."
      />
      <AdminFrame>
        <CmsManager />
      </AdminFrame>
    </div>
  );
}
