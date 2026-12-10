"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { useEffect, useState, useTransition } from "react";
import {
  AdminAlert,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";

type Revision = {
  id: string;
  revision_number: number;
  note: string | null;
  created_at: string;
  snapshot: {
    title?: string;
    status?: string;
  };
};

export function RevisionsPanel({
  entryId,
  onRestored,
}: {
  entryId: string;
  onRestored: () => void;
}) {
  const [items, setItems] = useState<Revision[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function load() {
    return adminFetch(`/api/cms/${entryId}/revisions`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load revisions");
        setItems((data.items as Revision[]) ?? []);
      })
      .catch((e) => setError(e.message));
  }

  useEffect(() => {
    startTransition(() => {
      load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryId]);

  if (!items.length && !error) {
    return (
      <p className="text-sm text-slate">
        No earlier versions yet. Each save creates a revision you can restore.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <AdminAlert>{error}</AdminAlert> : null}
      {info ? <AdminAlert tone="info">{info}</AdminAlert> : null}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {items.map((rev) => {
          const snap =
            rev.snapshot && typeof rev.snapshot === "object"
              ? rev.snapshot
              : {};
          return (
            <li
              key={rev.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="font-extrabold text-navy">
                  Revision {rev.revision_number}
                  {snap.title ? ` · ${snap.title}` : ""}
                </p>
                <p className="text-sm text-slate">
                  {new Date(rev.created_at).toLocaleString("en-PH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  {snap.status ? ` · ${snap.status}` : ""}
                  {rev.note ? ` · ${rev.note}` : ""}
                </p>
              </div>
              <button
                type="button"
                className={pending ? secondaryBtnClass : primaryBtnClass}
                disabled={pending}
                onClick={() => {
                  if (
                    !confirm(
                      `Restore revision ${rev.revision_number}? Your current version is saved first.`,
                    )
                  ) {
                    return;
                  }
                  startTransition(async () => {
                    setError(null);
                    setInfo(null);
                    const res = await adminFetch(
                      `/api/cms/${entryId}/revisions`,
                      {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ revisionId: rev.id }),
                      },
                    );
                    const data = await res.json();
                    if (!res.ok) {
                      setError(data.error || "Could not restore");
                      return;
                    }
                    setInfo(`Restored revision ${rev.revision_number}.`);
                    await load();
                    onRestored();
                  });
                }}
              >
                Restore
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
