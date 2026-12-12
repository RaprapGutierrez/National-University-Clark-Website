import type { Metadata } from "next";
import { MenuEditor } from "@/components/admin/MenuEditor";
import { AdminFrame } from "@/components/admin/ui";

export const metadata: Metadata = {
  title: "Menu editor",
};

export default function MenuPage() {
  return (
    <AdminFrame>
      <MenuEditor />
    </AdminFrame>
  );
}
