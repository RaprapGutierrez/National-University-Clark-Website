"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { fieldClass, labelClass, primaryBtnClass } from "@/components/admin/ui";

export function SetupForm() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("NU Clark Developer");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    adminFetch("/api/admin/bootstrap")
      .then((r) => r.json())
      .then((data) => {
        if (data.bootstrapOpen === false) {
          setStatus("Bootstrap already completed. Use /admin/login.");
        } else if (data.migrationApplied === false) {
          setError(
            data.detail ||
              "Migration not applied yet. Run the SQL in supabase/migrations first.",
          );
        }
      })
      .catch(() => {
        setError("Could not reach bootstrap API.");
      });
  }, []);

  return (
    <form
      className="mt-8 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          setError(null);
          setStatus(null);
          const res = await adminFetch("/api/admin/bootstrap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              secret,
              email,
              password,
              full_name: fullName,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "Setup failed");
            return;
          }
          setStatus("Developer created. Redirecting to sign in…");
          router.replace("/admin/login");
        });
      }}
    >
      <label className={labelClass}>
        Setup secret
        <input
          type="password"
          required
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className={labelClass}>
        Full name
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className={labelClass}>
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className={labelClass}>
        Password
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
        />
      </label>
      {error ? (
        <p className="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="border-l-4 border-gold bg-mist px-4 py-3 text-sm font-semibold text-navy">
          {status}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={`${primaryBtnClass} w-full`}>
        {pending ? "Creating…" : "Create developer"}
      </button>
    </form>
  );
}
