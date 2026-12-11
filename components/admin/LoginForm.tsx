"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { fieldClass, labelClass, primaryBtnClass } from "@/components/admin/ui";
import { PasswordInput } from "@/components/admin/PasswordInput";
import {
  SplashScreen,
  splashDuration,
  wait,
} from "@/components/admin/SplashScreen";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [splash, setSplash] = useState(false);

  return (
    <>
      {splash ? <SplashScreen mode="in" /> : null}
      <form
        className="mt-8 space-y-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          setError(null);

          const gate = await adminFetch("/api/admin/auth/gate", {
            method: "POST",
          });
          if (gate.status === 429) {
            setPending(false);
            setError("Too many sign-in attempts. Please wait a few minutes.");
            return;
          }
          if (!gate.ok) {
            setPending(false);
            setError("Sign-in temporarily unavailable. Refresh and try again.");
            return;
          }

          const supabase = createClient();
          const { error: signError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signError) {
            setPending(false);
            setError("Incorrect email or password.");
            return;
          }

          const me = await adminFetch("/api/admin/me");
          if (!me.ok) {
            await supabase.auth.signOut();
            setPending(false);
            setError(
              "This email does not have publishing access. Ask a developer to invite you.",
            );
            return;
          }

          const dest =
            nextPath.startsWith("/admin") && nextPath !== "/admin/login"
              ? nextPath
              : "/admin";

          // Welcome screen with the NU logo, then open the admin.
          setSplash(true);
          try {
            await wait(splashDuration());
            router.replace(dest);
            router.refresh();
          } catch {
            setSplash(false);
            setPending(false);
            setError("Could not open the admin. Please try again.");
          }
        }}
      >
        <label className={labelClass}>
          Work email
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldClass}
            placeholder="you@nu-clark.edu.ph"
          />
        </label>
        <label className={labelClass}>
          <span id="login-password-label">Password</span>
          <PasswordInput
            required
            autoComplete="current-password"
            aria-labelledby="login-password-label"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldClass}
            placeholder="••••••••"
          />
        </label>
        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 ring-1 ring-red-100">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className={`${primaryBtnClass} w-full`}
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </>
  );
}
