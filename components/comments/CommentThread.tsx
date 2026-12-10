"use client";

import { useEffect, useState, useTransition } from "react";

type CommentItem = {
  id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export function CommentThread({
  slug,
  type,
}: {
  slug: string;
  type?: "news" | "event" | "research" | "post";
}) {
  const [entryId, setEntryId] = useState<string | null>(null);
  const [items, setItems] = useState<CommentItem[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams({ slug });
    if (type) params.set("type", type === "news" ? "news" : type);
    fetch(`/api/comments?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.entryId) setEntryId(data.entryId);
        setItems((data.items as CommentItem[]) ?? []);
      })
      .catch(() => undefined);
  }, [slug, type]);

  if (!entryId) return null;

  return (
    <section className="mt-8 border-t border-line pt-8">
      <h3 className="text-lg font-extrabold text-navy">Comments</h3>
      <p className="mt-1 text-sm text-slate">
        Share a note for the campus community. New comments wait for staff review.
      </p>

      <ul className="mt-5 space-y-4">
        {items.map((c) => (
          <li key={c.id} className="rounded-2xl bg-mist/60 px-4 py-3">
            <p className="text-sm font-extrabold text-navy">{c.author_name}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate">{c.body}</p>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="text-sm text-slate">Be the first to comment.</li>
        ) : null}
      </ul>

      <form
        className="mt-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            setError(null);
            setMessage(null);
            const res = await fetch("/api/comments", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                entryId,
                authorName: name,
                authorEmail: email || undefined,
                body,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              setError(data.error || "Could not post comment");
              return;
            }
            setBody("");
            setMessage(data.message || "Thanks for commenting.");
            if (data.item?.status === "approved") {
              const refreshed = await fetch(
                `/api/comments?entryId=${encodeURIComponent(entryId)}`,
              );
              if (refreshed.ok) {
                const next = await refreshed.json();
                setItems((next.items as CommentItem[]) ?? []);
              }
            }
          });
        }}
      >
        <label className="block text-sm font-bold text-navy">
          Name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy"
          />
        </label>
        <label className="block text-sm font-bold text-navy">
          Email (optional)
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy"
          />
        </label>
        <label className="block text-sm font-bold text-navy">
          Comment
          <textarea
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy"
            placeholder="Keep it respectful and on-topic."
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-5 text-sm font-extrabold uppercase tracking-wider text-gold disabled:opacity-60"
        >
          {pending ? "Sending" : "Post comment"}
        </button>
        {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
        {message ? <p className="text-sm font-semibold text-royal">{message}</p> : null}
      </form>
    </section>
  );
}
