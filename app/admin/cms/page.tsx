import type { Metadata } from "next";
import { CmsDesk } from "@/app/admin/cms/CmsDesk";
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
        text="Write news, events, and research. Manage categories, then publish when ready."
      />
      <AdminFrame>
        <CmsDesk />
      </AdminFrame>
    </div>
  );
}
