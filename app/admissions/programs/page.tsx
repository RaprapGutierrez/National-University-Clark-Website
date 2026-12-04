import type { Metadata } from "next";
import { ProgramsManager } from "@/components/admin/ProgramsManager";
import { AdminFrame } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Programs",
};

export default function ProgramsPage() {
  return (
    <AdminFrame>
      <ProgramsManager />
    </AdminFrame>
  );
}
