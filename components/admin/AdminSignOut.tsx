"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  SplashScreen,
  splashDuration,
  wait,
} from "@/components/admin/SplashScreen";

export function AdminSignOut() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  return (
    <>
      {leaving ? <SplashScreen mode="out" /> : null}
      <button
        type="button"
        disabled={leaving}
        onClick={async () => {
          if (leaving) return;
          setLeaving(true);

          // Sign out while the goodbye screen with the NU logo is showing.
          const minimum = wait(splashDuration());
          try {
            const supabase = createClient();
            await supabase.auth.signOut();
          } catch {
            /* go to the sign in page anyway */
          }
          await minimum;

          router.replace("/admin/login");
          router.refresh();
        }}
        className="rounded-full bg-navy px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:bg-royal disabled:opacity-60 sm:text-xs"
      >
        Sign out
      </button>
    </>
  );
}
