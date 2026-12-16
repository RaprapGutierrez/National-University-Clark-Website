import type { Metadata } from "next";
import { ProgramsManager } from "@/components/admin/ProgramsManager";
import { AdminFrame, AdminPageHeader } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Programs",
};

export default function ProgramsPage() {
  return (
    <AdminFrame>
      <AdminPageHeader
        kicker="Academics"
        title="Programs"
        text="Manage strands and programs for each school — add, edit, reorder, or hide."
      />
      <ProgramsManager />
    </AdminFrame>
  );
}
