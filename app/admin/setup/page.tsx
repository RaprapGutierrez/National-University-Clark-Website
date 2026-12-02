import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SetupForm } from "@/components/admin/SetupForm";
import { hasSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Desk setup",
  robots: { index: false, follow: false },
};

export default function AdminSetupPage() {
  if (!process.env.SETUP_SECRET?.trim() || !hasSupabaseConfig()) {
    notFound();
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-navy">
      <Image
        src="/nu-clark-building.jpg"
        alt=""
        fill
        className="object-cover opacity-30"
        priority
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-br from-navy via-navy/90 to-royal/40"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 top-0 h-56 w-56 rotate-45 rounded-[2rem] bg-gold/80"
      />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-[1.75rem] bg-white/95 p-8 text-navy shadow-[0_30px_80px_-36px_rgba(0,0,0,0.55)] ring-1 ring-white/20 backdrop-blur sm:p-10">
          <span
            aria-hidden
            className="mb-6 block h-1.5 w-16 rounded-full bg-gold"
          />
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-royal">
            Desk setup
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            Staff access
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate">
            Create the first developer, or recover an existing staff password
            with your setup secret. Remove{" "}
            <code className="rounded bg-mist px-1.5 py-0.5 text-xs font-semibold">
              SETUP_SECRET
            </code>{" "}
            after you are done.
          </p>
          <SetupForm />
        </div>
      </div>
    </div>
  );
}
