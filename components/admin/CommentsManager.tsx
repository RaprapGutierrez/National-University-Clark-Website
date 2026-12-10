"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { useEffect, useState, useTransition } from "react";
import {
  AdminAlert,
  AdminPanel,
  AdminPanelTitle,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/admin/ui";

type CommentRow = {
  id: string;
  author_name: string;
  author_email: string | null;
  body: string;
  status: string;
  created_at: string;
  cms_entries?:
    | { title: string; slug: string; type: string }
    | { title: string; slug: string; type: string }[]
    | null;
};

function entryLabel(row: CommentRow) {
  const raw = row.cms_entries;
  const entry = Array.isArray(raw) ? raw[0] : raw;
  return entry?.title || "Story";
}

export function CommentsManager() {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">(
    "pending",
  );
  const [items, setItems] = useState<CommentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function load(nextStatus = status) {
    const res = await adminFetch(`/api/admin/comments?status=${nextStatus}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load comments");
    setItems((data.items as CommentRow[]) ?? []);
  }

  useEffect(() => {
    startTransition(() => {
      load().catch((e) => setError(e.message));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div className="space-y-6">
      <AdminPanel>
        <AdminPanelTitle
          kicker="Moderate"
          title="Visitor comments"
          text="Approve helpful notes. Reject spam or off-topic posts."
        />
        <div className="mb-5 flex flex-wrap gap-2">
          {(
            [
              { id: "pending", label: "Waiting" },
              { id: "approved", label: "Approved" },
              { id: "rejected", label: "Rejected" },
              { id: "all", label: "All" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatus(t.id)}
              className={`rounded-full px-4 py-2 text-sm font-extrabold transition ${
                status === t.id
                  ? "bg-navy text-gold"
                  : "bg-white text-navy ring-1 ring-navy/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error ? <AdminAlert>{error}</AdminAlert> : null}
        {info ? (
          <div className="mb-4">
            <AdminAlert tone="info">{info}</AdminAlert>
          </div>
        ) : null}

        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="py-5">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-royal">
                {entryLabel(item)} · {item.status}
              </p>
              <p className="mt-1 font-extrabold text-navy">{item.author_name}</p>
              {item.author_email ? (
                <p className="text-sm text-slate">{item.author_email}</p>
              ) : null}
              <p className="mt-2 text-sm leading-relaxed text-slate">{item.body}</p>
              {item.status === "pending" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={primaryBtnClass}
                    disabled={pending}
                    onClick={() => {
                      startTransition(async () => {
                        setError(null);
                        const res = await adminFetch(
                          `/api/admin/comments/${item.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "approved" }),
                          },
                        );
                        if (!res.ok) {
                          const data = await res.json();
                          setError(data.error || "Could not approve");
                          return;
                        }
                        setInfo("Comment approved.");
                        await load();
                      });
                    }}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className={secondaryBtnClass}
                    disabled={pending}
                    onClick={() => {
                      startTransition(async () => {
                        setError(null);
                        const res = await adminFetch(
                          `/api/admin/comments/${item.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "rejected" }),
                          },
                        );
                        if (!res.ok) {
                          const data = await res.json();
                          setError(data.error || "Could not reject");
                          return;
                        }
                        setInfo("Comment rejected.");
                        await load();
                      });
                    }}
                  >
                    Reject
                  </button>
                </div>
              ) : null}
            </li>
          ))}
          {items.length === 0 ? (
            <li className="py-8 text-sm text-slate">
              {status === "pending"
                ? "No comments waiting for review."
                : "No comments in this list."}
            </li>
          ) : null}
        </ul>
      </AdminPanel>
    </div>
  );
}
