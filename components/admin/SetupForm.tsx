"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";
import { PasswordInput } from "@/components/admin/PasswordInput";

type SetupMode = "create" | "recover";

export function SetupForm() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("NU Clark Developer");
  const [mode, setMode] = useState<SetupMode>("create");
  const [recoverAvailable, setRecoverAvailable] = useState(false);
  const [createAvailable, setCreateAvailable] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    adminFetch("/api/admin/bootstrap")
      .then(async (r) => {
        if (r.status === 404) {
          setError(
            "Setup is disabled. Add SETUP_SECRET to your environment, redeploy, then return here.",
          );
          return;
        }
        const data = await r.json();
        if (data.migrationApplied === false) {
          setError(
            data.detail ||
              "Migration not applied yet. Run the SQL in supabase/migrations first.",
          );
          return;
        }
        const canCreate = data.bootstrapOpen !== false;
        const canRecover =
          data.recoverOpen === true || data.bootstrapOpen === false;
        setCreateAvailable(canCreate);
        setRecoverAvailable(canRecover);
        setMode(canCreate ? "create" : "recover");
        if (!canCreate && canRecover) {
          setStatus(
            "A developer already exists. Use recover to reset that account password, then sign in.",
          );
        }
        setReady(true);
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
              mode,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(
              typeof data.error === "string" ? data.error : "Setup failed",
            );
            return;
          }
          setStatus(
            mode === "recover"
              ? "Password updated. Redirecting to sign in…"
              : "Developer created. Redirecting to sign in…",
          );
          router.replace("/admin/login");
        });
      }}
    >
      {recoverAvailable && createAvailable ? (
        <div className="flex gap-2">
          <button
            type="button"
            className={mode === "create" ? primaryBtnClass : secondaryBtnClass}
            onClick={() => setMode("create")}
          >
            Create
          </button>
          <button
            type="button"
            className={mode === "recover" ? primaryBtnClass : secondaryBtnClass}
            onClick={() => setMode("recover")}
          >
            Recover
          </button>
        </div>
      ) : null}

      <label className={labelClass}>
        <span id="setup-secret-label">Setup secret</span>
        <PasswordInput
          required
          autoComplete="off"
          aria-labelledby="setup-secret-label"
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
          autoComplete="name"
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
          autoComplete="username"
          placeholder="admin@nu-clark.edu.ph"
        />
      </label>
      <label className={labelClass}>
        <span id="setup-password-label">
          {mode === "recover" ? "New password" : "Password"}
        </span>
        <PasswordInput
          required
          minLength={12}
          aria-labelledby="setup-password-label"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
          autoComplete="new-password"
        />
        <span className="mt-1.5 block text-xs font-medium normal-case tracking-normal text-slate">
          At least 12 characters.
        </span>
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
      <button
        type="submit"
        disabled={pending || !ready}
        className={`${primaryBtnClass} w-full`}
      >
        {pending
          ? mode === "recover"
            ? "Updating…"
            : "Creating…"
          : mode === "recover"
            ? "Reset password"
            : "Create developer"}
      </button>
      <p className="text-center text-sm text-slate">
        Already set up?{" "}
        <Link
          href="/admin/login"
          className="font-bold text-royal hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
