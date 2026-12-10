import type { Metadata } from "next";
import { CommentsManager } from "@/components/admin/CommentsManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Comments",
};

export default function AdminCommentsPage() {
  return (
    <div className="pb-10">
      <AdminPageHeader
        kicker="Editor"
        title="Moderate comments"
        text="Review visitor comments on published stories before they appear on the site."
      />
      <AdminFrame>
        <CommentsManager />
      </AdminFrame>
    </div>
  );
}
