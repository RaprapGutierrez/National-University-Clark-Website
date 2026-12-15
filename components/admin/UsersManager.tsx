"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import { useEffect, useState, useTransition } from "react";
import type { AppRole } from "@/lib/supabase/database.types";
import {
  ASSIGNABLE_STAFF_ROLES,
  EDITOR_ASSIGNABLE_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/auth/roles";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  fieldClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

type UserRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  is_active: boolean;
  roles: AppRole[];
};

export function UsersManager({
  currentUserId,
  isDeveloper,
}: {
  currentUserId: string;
  isDeveloper: boolean;
}) {
  const inviteRoles = isDeveloper
    ? ASSIGNABLE_STAFF_ROLES
    : EDITOR_ASSIGNABLE_ROLES;
  const [items, setItems] = useState<UserRow[]>([]);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AppRole>("admin");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [showTemp, setShowTemp] = useState(false);
  const [pending, startTransition] = useTransition();
  const [roleConfirm, setRoleConfirm] = useState<{ user: UserRow; next: AppRole[]; label: string; message: string; confirmLabel: string } | null>(null);
  const [savingRoles, setSavingRoles] = useState(false);

  async function load() {
    const res = await adminFetch("/api/admin/users");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load staff");
    setItems((data.items as UserRow[]).filter((u) => u.roles.length > 0));
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
    });
  }, []);

  function saveRoles(userId: string, next: AppRole[]) {
    setSavingRoles(true);
    setError(null);
    startTransition(async () => {
      try {
        const res = await adminFetch(`/api/admin/users/${userId}/roles`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roles: next }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError((data as { error?: string }).error || "Update failed");
          return;
        }
        setRoleConfirm(null);
        await load();
      } catch {
        setError("Update failed. Please try again.");
      } finally {
        setSavingRoles(false);
      }
    });
  }

  return (
    <div className="space-y-8">
      <AdminPanel className="admin-fade">
        <AdminPanelTitle
          kicker="Invite"
          title="Add a staff member"
          text={
            isDeveloper
              ? "Give a teammate Editor or Administrator access."
              : "Invite an Editor who can write, publish, and moderate."
          }
        />

        <ol className="mb-6 grid gap-2 sm:grid-cols-3">
          {[
            "1. Enter their email",
            "2. Choose their access",
            "3. Share the password once",
          ].map((step) => (
            <li
              key={step}
              className="rounded-2xl bg-mist px-4 py-3 text-sm font-bold text-navy"
            >
              {step}
            </li>
          ))}
        </ol>

        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {inviteRoles.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-2xl border p-4 text-left transition ${
                role === r
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white hover:border-navy/30"
              }`}
            >
              <p className="font-extrabold">{ROLE_LABELS[r]}</p>
              <p
                className={`mt-1 text-sm ${role === r ? "text-white/75" : "text-slate"}`}
              >
                {ROLE_DESCRIPTIONS[r]}
              </p>
            </button>
          ))}
        </div>

        <form
          className="grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              setError(null);
              setInfo(null);
              setTempPassword(null);
              const res = await adminFetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  email,
                  full_name: fullName || undefined,
                  role,
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                setError(data.error || "Could not add staff");
                return;
              }
              setEmail("");
              setFullName("");
              setInfo(
                data.message ||
                  "Staff access granted. Share login details privately.",
              );
              if (data.temporaryPassword) {
                setTempPassword(data.temporaryPassword);
                setShowTemp(false);
              }
              await load();
            });
          }}
        >
          <label className={labelClass}>
            Work email
            <input
              required
              type="email"
              placeholder="name@nu-clark.edu.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Full name (optional)
            <input
              placeholder="Juan Dela Cruz"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={fieldClass}
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={pending}
              className={primaryBtnClass}
            >
              {pending ? "Adding" : "Add staff member"}
            </button>
          </div>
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
        {tempPassword ? (
          <div className="mt-4 rounded-2xl bg-gold/15 px-4 py-4 ring-1 ring-gold/40">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-navy">
              Temporary password — share privately once
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code
                aria-label={
                  showTemp ? "Temporary password" : "Temporary password, hidden"
                }
                className="rounded-xl bg-white px-3 py-2 text-sm font-extrabold text-navy"
              >
                {showTemp ? tempPassword : "•".repeat(tempPassword.length)}
              </code>
              <button
                type="button"
                className={secondaryBtnClass}
                aria-pressed={showTemp}
                onClick={() => setShowTemp((s) => !s)}
              >
                {showTemp ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                className={secondaryBtnClass}
                onClick={() => navigator.clipboard.writeText(tempPassword)}
              >
                Copy password
              </button>
            </div>
          </div>
        ) : null}
      </AdminPanel>

      <AdminPanel className="admin-fade-delay">
        <AdminPanelTitle
          kicker="Team"
          title="Staff with access"
          text={
            isDeveloper
              ? "Turn roles on or off. Developer access is protected."
              : "Toggle Editor access for campus writers."
          }
        />
        <ul className="divide-y divide-line">
          {items.map((user) => {
            const isSelf = user.id === currentUserId;
            const isDev = user.roles.includes("developer");
            const isAdminUser = user.roles.includes("superadmin");
            const lockedForAdmin = !isDeveloper && (isDev || isAdminUser);
            const toggleRoles = isDeveloper
              ? ASSIGNABLE_STAFF_ROLES
              : EDITOR_ASSIGNABLE_ROLES;

            return (
              <li key={user.id} className="py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold text-navy">
                    {user.full_name || user.email || user.id}
                  </p>
                  {isSelf ? (
                    <span className="rounded-full bg-navy px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-gold">
                      You
                    </span>
                  ) : null}
                  {isDev ? (
                    <span className="rounded-full bg-gold/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy">
                      Developer
                    </span>
                  ) : null}
                  {isAdminUser && !isDev ? (
                    <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy">
                      Administrator
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate">{user.email}</p>
                {lockedForAdmin ? (
                  <p className="mt-2 text-sm text-slate">
                    Only a developer can change this account&apos;s access.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {toggleRoles.map((r) => {
                      const active = user.roles.includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          title={ROLE_DESCRIPTIONS[r]}
                          onClick={() => {
                            const next: AppRole[] = active
                              ? user.roles.filter((x): x is AppRole => x !== r)
                              : isDeveloper
                                ? [...user.roles, r]
                                : ["admin"];
                            const finalRoles: AppRole[] = isDeveloper ? next : (active ? [] : ["admin"]);
                            if (active && isSelf && r === "admin") {
                              setRoleConfirm({
                                user,
                                next: finalRoles,
                                label: "Confirm access change",
                                message: "Remove your own Administrator access? You will no longer be able to edit content.",
                                confirmLabel: "Remove access",
                              });
                              return;
                            }
                            saveRoles(user.id, finalRoles);
                          }}
                          className={`rounded-full px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                            active
                              ? "bg-navy text-gold"
                              : "bg-white text-slate ring-1 ring-navy/10 hover:ring-navy/30"
                          }`}
                        >
                          {ROLE_LABELS[r]}
                        </button>
                      );
                    })}
                    {isDeveloper ? (
                      <button
                        type="button"
                        title={ROLE_DESCRIPTIONS.developer}
                        onClick={() => {
                          const active = user.roles.includes("developer");
                          const developerRole: AppRole = "developer";
                          const next: AppRole[] = active
                            ? user.roles.filter((x): x is AppRole => x !== "developer")
                            : [...user.roles, developerRole];
                          setRoleConfirm({
                            user,
                            next,
                            label: active ? "Confirm access change" : "Confirm access change",
                            message: active
                              ? (isSelf
                                  ? "Remove your own developer access? You may lose the ability to manage staff."
                                  : `Remove developer access for ${user.email}?`)
                              : `Give developer access to ${user.email}? They will be able to invite Administrators.`,
                            confirmLabel: active ? "Remove access" : "Give access",
                          });
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                          user.roles.includes("developer")
                            ? "bg-gold text-navy"
                            : "border border-dashed border-gold/70 bg-white text-navy/70 hover:border-gold"
                        }`}
                      >
                        Developer
                      </button>
                    ) : null}
                  </div>
                )}
              </li>
            );
          })}
          {items.length === 0 ? (
            <li className="rounded-2xl bg-mist/70 px-5 py-8 text-sm leading-relaxed text-slate">
              <p className="font-extrabold text-navy">No staff yet</p>
              <p className="mt-2 max-w-xl">
                Add a teammate above so they can write and publish content.
              </p>
            </li>
          ) : null}
        </ul>
      </AdminPanel>

      <ConfirmDialog
        open={!!roleConfirm}
        title={roleConfirm?.label || "Confirm access change"}
        itemName={roleConfirm?.user.email || roleConfirm?.user.full_name || undefined}
        message={roleConfirm?.message || "Are you sure you want to continue?"}
        confirmLabel={roleConfirm?.confirmLabel || "Continue"}
        cancelLabel="Cancel"
        tone="default"
        busy={savingRoles}
        onCancel={() => { if (!savingRoles) setRoleConfirm(null); }}
        onConfirm={() => {
          if (!roleConfirm) return;
          saveRoles(roleConfirm.user.id, roleConfirm.next);
        }}
      />
    </div>
  );
}
