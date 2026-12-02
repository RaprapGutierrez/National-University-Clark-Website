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
        title="Add campus photos"
        text="Upload a picture, copy the link if you need it, or attach photos while writing a story — whichever feels easier."
      />
      <AdminFrame>
        <MediaManager />
      </AdminFrame>
    </div>
  );
}
