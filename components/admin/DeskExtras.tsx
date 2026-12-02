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
    <div className="mt-14 grid gap-6 lg:grid-cols-2 sm:mt-16">
      <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
          Recent activity
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-navy">Who did what</h2>
        <div className="mt-3 flex items-center gap-2">
          <span className="h-1.5 w-16 rounded-full bg-gold" />
          <span className="h-1.5 w-3 rounded-full bg-gold/50" />
        </div>

        {error ? (
          <p className="mt-6 text-sm text-slate">{error}</p>
        ) : activity.length === 0 ? (
          <p className="mt-6 text-sm text-slate">
            No activity yet. Publish a story to see it here.
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {activity.map((item) => (
              <li
                key={item.id}
                className="rounded-2xl bg-mist/70 px-4 py-3 text-sm"
              >
                <p className="font-extrabold text-navy">
                  {item.actor_name}{" "}
                  <span className="font-semibold text-slate">
                    {friendlyAction(item.action)}
                  </span>
                </p>
                <p className="mt-1 text-xs font-semibold text-royal">
                  {formatWhen(item.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
          Go-live checklist
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-navy">
          Production readiness
        </h2>
        <div className="mt-3 flex items-center gap-2">
          <span className="h-1.5 w-16 rounded-full bg-gold" />
          <span className="h-1.5 w-3 rounded-full bg-gold/50" />
        </div>

        <ul className="mt-6 space-y-3">
          {checklist.map((item) => (
            <li
              key={item.label}
              className="flex items-start gap-3 rounded-2xl bg-mist/70 px-4 py-3"
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  item.ok
                    ? "bg-navy text-gold"
                    : "bg-white text-slate ring-1 ring-line"
                }`}
              >
                {item.ok ? "OK" : "!"}
              </span>
              <span>
                <span className="block text-sm font-extrabold text-navy">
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

        {health?.hints.publicOrigin ? (
          <p className="mt-4 text-xs font-semibold text-slate">
            Public origin hint: {health.hints.publicOrigin}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/admin/cms" className={secondaryBtnClass}>
            Open Stories
          </Link>
          <Link href="/admin/account" className={secondaryBtnClass}>
            Account
          </Link>
        </div>
      </section>
    </div>
  );
}
