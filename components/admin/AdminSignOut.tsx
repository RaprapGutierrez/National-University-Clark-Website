"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AdminSignOut() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.replace("/admin/login");
        router.refresh();
      }}
      className="rounded-full bg-navy px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:bg-royal sm:text-xs"
    >
      Sign out
    </button>
  );
}
