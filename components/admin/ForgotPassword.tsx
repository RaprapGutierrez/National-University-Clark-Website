"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { fieldClass, labelClass, secondaryBtnClass } from "@/components/admin/ui";

export function ForgotPassword() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        className="mt-4 text-sm font-bold text-royal underline"
        onClick={() => setOpen(true)}
      >
        Forgot password?
      </button>
    );
  }

  return (
    <div className="mt-6 rounded-2xl bg-mist/70 p-4">
      <p className="text-sm font-extrabold text-navy">Reset password</p>
      <p className="mt-1 text-sm text-slate">
        We will email a reset link if this account exists.
      </p>
      <label className={`${labelClass} mt-4`}>
        Work email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
          placeholder="you@nu-clark.edu.ph"
        />
      </label>
      <button
        type="button"
        disabled={pending}
        className={`${secondaryBtnClass} mt-4`}
        onClick={() => {
          startTransition(async () => {
            setError(null);
            setMessage(null);
            const supabase = createClient();
            const origin = window.location.origin;
            const { error: resetError } =
              await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/admin/account?recovery=1")}`,
              });
            if (resetError) {
              setError("Could not send reset email. Try again later.");
              return;
            }
            setMessage(
              "If that email has access, a reset link is on the way. Check your inbox.",
            );
          });
        }}
      >
        {pending ? "Sending" : "Send reset link"}
      </button>
      {error ? (
        <p className="mt-3 text-sm font-semibold text-red-800">{error}</p>
      ) : null}
      {message ? (
        <p className="mt-3 text-sm font-semibold text-navy">{message}</p>
      ) : null}
    </div>
  );
}
