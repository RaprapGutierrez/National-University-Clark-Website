"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import { useState, useTransition } from "react";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  fieldClass,
  labelClass,
  primaryBtnClass,
} from "@/components/admin/ui";
import { PasswordInput } from "@/components/admin/PasswordInput";

export function AccountManager({
  email,
  recovery = false,
}: {
  email: string | null;
  recovery?: boolean;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <AdminPanel className="admin-fade">
      <AdminPanelTitle
        kicker="Account"
        title={recovery ? "Choose a new password" : "Change password"}
        text={
          recovery
            ? `Finish resetting access for ${email ?? "your account"}.`
            : `Signed in as ${email ?? "staff"}. Use a long password you do not reuse elsewhere.`
        }
      />

      <form
        className="mt-2 grid max-w-xl gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setInfo(null);
          if (newPassword !== confirm) {
            setError("New passwords do not match.");
            return;
          }
          startTransition(async () => {
            const res = await adminFetch("/api/admin/account/password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                currentPassword: recovery ? undefined : currentPassword,
                newPassword,
                recovery,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              setError(data.error || "Could not update password");
              return;
            }
            setCurrentPassword("");
            setNewPassword("");
            setConfirm("");
            setInfo("Password updated. Use it next time you sign in.");
            if (recovery) {
              window.history.replaceState({}, "", "/admin/account");
            }
          });
        }}
      >
        {!recovery ? (
          <label className={labelClass}>
            <span id="account-current-label">Current password</span>
            <PasswordInput
              required
              autoComplete="current-password"
              aria-labelledby="account-current-label"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={fieldClass}
            />
          </label>
        ) : null}
        <label className={labelClass}>
          <span id="account-new-label">New password (min 12 characters)</span>
          <PasswordInput
            aria-labelledby="account-new-label"
            required
            minLength={12}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={fieldClass}
          />
        </label>
        <label className={labelClass}>
          <span id="account-confirm-label">Confirm new password</span>
          <PasswordInput
            aria-labelledby="account-confirm-label"
            required
            minLength={12}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={fieldClass}
          />
        </label>
        <button type="submit" disabled={pending} className={primaryBtnClass}>
          {pending
            ? "Updating"
            : recovery
              ? "Save new password"
              : "Update password"}
        </button>
      </form>

      {error ? (
        <div className="mt-4">
          <AdminAlert>{error}</AdminAlert>
        </div>
      ) : null}
      {info ? (
        <div className="mt-4">
          <AdminAlert tone="info">{info}</AdminAlert>
        </div>
      ) : null}
    </AdminPanel>
  );
}
