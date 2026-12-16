import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ForgotPassword } from "@/components/admin/ForgotPassword";
import { LoginForm } from "@/components/admin/LoginForm";
import { Dots } from "@/components/Shapes";
import { hasSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!hasSupabaseConfig()) {
    notFound();
  }

  const params = await searchParams;
  const nextPath =
    params.next?.startsWith("/admin") && !params.next.startsWith("/admin/login")
      ? params.next
      : "/admin";

  return (
    <div className="relative min-h-screen overflow-hidden bg-mist lg:grid lg:grid-cols-[1.15fr_0.85fr]">
      <div className="relative isolate min-h-[48vh] overflow-hidden bg-navy text-white lg:min-h-screen">
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-5 bg-gold lg:hidden"
          style={{ clipPath: "polygon(0 40%, 100% 0, 100% 100%, 0 100%)" }}
        />

        <Image
          src="/nu-clark-building.jpg"
          alt="National University Clark campus"
          fill
          priority
          className="object-cover opacity-40"
          sizes="(max-width: 1024px) 100vw, 55vw"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-br from-navy via-navy/85 to-royal/50"
        />

        <svg
          aria-hidden
          viewBox="0 0 2400 900"
          preserveAspectRatio="xMaxYMid slice"
          className="pointer-events-none absolute inset-0 -z-0 hidden h-full w-full select-none lg:block"
        >
          <polygon
            points="1900,0 2400,0 2400,900 1500,900"
            className="fill-royal"
            fillOpacity="0.28"
          />
          <polygon
            points="2400,0 1980,0 2400,420"
            fill="#f5a000"
            fillOpacity="0.95"
          />
          <polygon
            points="2240,0 2320,0 2060,900 1980,900"
            className="fill-gold"
          />
        </svg>

        <Dots className="absolute bottom-24 left-8 hidden text-white/15 md:block" />
        <span
          aria-hidden
          className="pointer-events-none absolute -left-16 top-36 h-56 w-56 rounded-full border-[22px] border-gold/10"
        />

        <div className="relative z-10 flex h-full flex-col justify-between px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-16">
          <Image
            src="/nu-clark-logo.png"
            alt="NU Clark"
            width={1122}
            height={260}
            priority
            className="h-10 w-auto brightness-0 invert sm:h-11"
          />

          <div className="admin-fade max-w-xl pb-10 lg:pb-14">
            <p className="inline-block rounded-full bg-gold/15 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              National University Clark
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Publish for{" "}
              <span className="relative inline-block text-gold">
                NU Clark
                <span
                  aria-hidden
                  className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-gold/40"
                />
              </span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              Sign in to write news, add events, and upload photos for the
              campus website.
            </p>
          </div>
        </div>
      </div>

      <div className="relative flex items-center px-6 py-10 text-navy sm:px-10 lg:px-14">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/20"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rotate-45 rounded-[2rem] bg-royal/10"
        />

        <div className="admin-fade relative z-10 w-full max-w-md rounded-3xl bg-white p-7 shadow-sm ring-1 ring-[#d5dceb] sm:p-9">
          <Image
            src="/nu-clark-logo.png"
            alt="NU Clark"
            width={1122}
            height={260}
            className="mb-7 h-9 w-auto lg:hidden"
            priority
          />
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
            Staff only
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            Sign in
          </h2>
          <div className="mt-3 flex items-center gap-2">
            <span className="h-1.5 w-16 rounded-full bg-gold" />
            <span className="h-1.5 w-3 rounded-full bg-gold/50" />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate">
            Use the email and password shared by your developer. Student
            accounts cannot sign in here.
          </p>

          {params.error ? (
            <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              Sign-in failed. Try again.
            </p>
          ) : null}

          <LoginForm nextPath={nextPath} />
          <ForgotPassword />
        </div>
      </div>
    </div>
  );
}
