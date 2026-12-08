import type { Metadata } from "next";
import { SiteContentManager } from "@/components/admin/SiteContentManager";
import { AdminFrame } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Website editor",
};

export default function SiteContentPage() {
  return (
    <AdminFrame>
      <SiteContentManager />
    </AdminFrame>
  );
}
