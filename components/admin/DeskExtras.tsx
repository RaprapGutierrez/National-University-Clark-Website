"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { secondaryBtnClass } from "@/components/admin/ui";

type ActivityItem = {
  id: string;
  action: string;
  actor_name: string;
  entity_type: string;
  created_at: string;
  meta: Record<string, unknown> | null;
};

type HealthPayload = {
  checks: {
    supabaseConfigured: boolean;
    siteUrlSet: boolean;
    siteUrlLooksLocal: boolean;
    setupSecretPresent: boolean;
    serviceRolePresent: boolean;
    vercelDetected: boolean;
  };
  hints: { publicOrigin: string | null };
  viewer: { isDeveloper: boolean };
};

function friendlyAction(action: string) {
  const map: Record<string, string> = {
    "cms.create": "created a story",
    "cms.update": "updated a story",
    "cms.delete": "deleted a story",
    "media.upload": "uploaded a photo",
    "media.delete": "deleted a photo",
    "media.update": "updated a photo",
    "users.grant_role": "added staff access",
    "users.set_roles": "changed staff access",
    "account.password_change": "changed a password",
    "bootstrap.developer": "finished setup",
  };
  return map[action] || action.replace(/\./g, " ");
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function DeskExtras() {
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      try {
        const [actRes, healthRes] = await Promise.all([
          adminFetch("/api/admin/activity?limit=8"),
          adminFetch("/api/admin/health"),
        ]);
        if (actRes.ok) {
          const data = await actRes.json();
          setActivity(data.items ?? []);
        }
        if (healthRes.ok) {
          setHealth(await healthRes.json());
        }
      } catch {
        setError("Could not load desk extras.");
      } finally {
        setLoaded(true);
      }
    });
  }, []);

  const checks = health?.checks;
  const checklist = checks
    ? [
        {
          ok: checks.supabaseConfigured,
          label: "Supabase connected",
        },
        {
          ok: checks.serviceRolePresent,
          label: "Server key present",
        },
        {
          ok: checks.siteUrlSet && !checks.siteUrlLooksLocal,
          label: "Public site URL set for production",
          tip: "Set NEXT_PUBLIC_SITE_URL on Vercel to your live domain",
        },
        {
          ok: !checks.setupSecretPresent,
          label: "Setup secret removed",
          tip: "Remove SETUP_SECRET after first admin is created",
        },
      ]
    : [];

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d5dceb]">
        <h2 className="border-b border-[#e4e8f2] bg-[#f7f9fc] px-3 py-2.5 text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
          Recent activity
        </h2>
        <div className="p-3">
          {error ? (
            <p className="text-sm text-slate">{error}</p>
          ) : !loaded ? (
            <p className="text-sm text-slate">Loading activity…</p>
          ) : activity.length === 0 ? (
            <p className="text-sm text-slate">
              No activity yet. Publish a story to see it here.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {activity.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-[#f7f9fc] px-3 py-2 text-sm ring-1 ring-[#e4e8f2]"
                >
                  <p className="font-bold text-navy">
                    {item.actor_name}{" "}
                    <span className="font-semibold text-slate">
                      {friendlyAction(item.action)}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-slate">
                    {formatWhen(item.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d5dceb]">
        <h2 className="border-b border-[#e4e8f2] bg-[#f7f9fc] px-3 py-2.5 text-[11px] font-bold tracking-[0.14em] text-slate uppercase">
          Go-live checklist
        </h2>
        <div className="p-3">
          {!loaded ? (
            <p className="text-sm text-slate">Checking environment…</p>
          ) : checklist.length === 0 ? (
            <p className="text-sm text-slate">
              Health checks unavailable. Confirm Supabase env keys are set.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-start gap-2.5 rounded-xl bg-[#f7f9fc] px-3 py-2 ring-1 ring-[#e4e8f2]"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                      item.ok
                        ? "bg-navy text-gold"
                        : "bg-white text-slate ring-1 ring-[#d5dceb]"
                    }`}
                  >
                    {item.ok ? "OK" : "!"}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-navy">
                      {item.label}
                    </span>
                    {!item.ok && item.tip ? (
                      <span className="mt-0.5 block text-xs text-slate">
                        {item.tip}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {health?.hints.publicOrigin ? (
            <p className="mt-2 text-xs font-semibold text-slate">
              Public origin hint: {health.hints.publicOrigin}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/admin/cms" className={secondaryBtnClass}>
              Open Stories
            </Link>
            <Link href="/admin/account" className={secondaryBtnClass}>
              Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
