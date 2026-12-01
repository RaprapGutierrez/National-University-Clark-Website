import type { Metadata } from "next";
import { MediaManager } from "@/components/admin/MediaManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Photos",
};

export default function AdminMediaPage() {
  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker="Photos"
        title="Upload photos"
        text="Upload a campus photo, copy its link, then add it to a news story or event."
      />
      <AdminFrame>
        <MediaManager />
      </AdminFrame>
    </div>
  );
}
