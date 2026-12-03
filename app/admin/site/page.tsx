import type { Metadata } from "next";
import { SiteContentManager } from "@/components/admin/SiteContentManager";
import { AdminFrame } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Website text",
};

export default function SiteContentPage() {
  return (
    <AdminFrame>
      <SiteContentManager />
    </AdminFrame>
  );
}
