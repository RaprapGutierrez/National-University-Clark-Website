"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { useEffect, useState, useTransition } from "react";
import type { SiteSettings } from "@/lib/cms/site-settings";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  fieldClass,
  labelClass,
  primaryBtnClass,
} from "@/components/admin/ui";

const EMPTY: SiteSettings = {
  commentsHeld: true,
  contactEmail: "",
  contactPhone: "",
  searchHint: "Search news, events, and research",
};

export function SettingsManager() {
  const [settings, setSettings] = useState<SiteSettings>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(() => {
      adminFetch("/api/admin/settings")
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Could not load settings");
          setSettings(data.settings as SiteSettings);
        })
        .catch((e) => setError(e.message));
    });
  }, []);

  return (
    <AdminPanel>
      <AdminPanelTitle
        kicker="Administrator"
        title="Site settings"
        text="Global options for comments and visitor-facing contact hints. Editors keep using Website for page copy."
      />

      <form
        className="grid gap-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            setError(null);
            setInfo(null);
            const res = await adminFetch("/api/admin/settings", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ settings }),
            });
            const data = await res.json();
            if (!res.ok) {
              setError(data.error || "Could not save settings");
              return;
            }
            setSettings(data.settings as SiteSettings);
            setInfo("Settings saved.");
          });
        }}
      >
        <label className={`${labelClass} sm:col-span-2`}>
          <span className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.commentsHeld}
              onChange={(e) =>
                setSettings((s) => ({ ...s, commentsHeld: e.target.checked }))
              }
              className="size-4 accent-navy"
            />
            Hold new visitor comments for Editor review
          </span>
          <span className="mt-1 block text-sm font-normal text-slate">
            Recommended. Uncheck only if comments should appear immediately.
          </span>
        </label>

        <label className={labelClass}>
          Public contact email
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) =>
              setSettings((s) => ({ ...s, contactEmail: e.target.value }))
            }
            className={fieldClass}
            placeholder="info@nu-clark.edu.ph"
          />
        </label>
        <label className={labelClass}>
          Public contact phone
          <input
            value={settings.contactPhone}
            onChange={(e) =>
              setSettings((s) => ({ ...s, contactPhone: e.target.value }))
            }
            className={fieldClass}
            placeholder="+63 …"
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Search page hint
          <input
            value={settings.searchHint}
            onChange={(e) =>
              setSettings((s) => ({ ...s, searchHint: e.target.value }))
            }
            className={fieldClass}
            placeholder="Search news, events, and research"
          />
        </label>

        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className={primaryBtnClass}>
            {pending ? "Saving" : "Save settings"}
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
    </AdminPanel>
  );
}
