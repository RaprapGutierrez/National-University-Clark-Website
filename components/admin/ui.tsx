import type { ReactNode } from "react";

export const fieldClass =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-navy outline-none transition placeholder:font-medium placeholder:text-slate/50 focus:border-royal focus:ring-4 focus:ring-royal/10";

export const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.16em] text-royal";

export const primaryBtnClass =
  "inline-flex items-center justify-center rounded-md bg-gold px-5 py-2.5 text-sm font-extrabold text-navy transition hover:bg-[#ffd84a] active:scale-[0.99] disabled:opacity-60";

export const secondaryBtnClass =
  "inline-flex items-center justify-center rounded-md border border-navy/12 bg-white px-4 py-2 text-sm font-bold text-navy transition hover:border-navy/30 hover:bg-mist active:scale-[0.99] disabled:opacity-60";

export const dangerBtnClass =
  "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-bold text-red-700 transition hover:bg-red-50";

/** Quiet page title for inner admin pages (WP-style). */
export function AdminPageHeader({
  kicker,
  title,
  text,
}: {
  kicker: string;
  title: string;
  text?: string;
}) {
  return (
    <header className="admin-fade mb-6 border-b border-line pb-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
        {kicker}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
        {title}
      </h1>
      {text ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
          {text}
        </p>
      ) : null}
    </header>
  );
}

export function AdminPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`admin-fade rounded-xl border border-line bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function AdminPanelTitle({
  kicker,
  title,
  text,
}: {
  kicker?: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="mb-5">
      {kicker ? (
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
          {kicker}
        </p>
      ) : null}
      <h2 className="mt-1 text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
        {title}
      </h2>
      {text ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
          {text}
        </p>
      ) : null}
    </div>
  );
}

export function AdminAlert({
  tone = "error",
  children,
}: {
  tone?: "error" | "info" | "success";
  children: ReactNode;
}) {
  return (
    <p
      className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
        tone === "error"
          ? "bg-red-50 text-red-800"
          : tone === "success"
            ? "bg-gold/20 text-navy ring-1 ring-gold/40"
            : "bg-mist text-navy"
      }`}
    >
      {children}
    </p>
  );
}

export function AdminFrame({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-7xl">{children}</div>;
}

/** Horizontal step guide for non-technical flows. */
export function GuideSteps({
  steps,
  current,
  onSelect,
}: {
  steps: Array<{ id: string; label: string; hint?: string }>;
  current: number;
  onSelect?: (index: number) => void;
}) {
  const progress = ((current + 1) / steps.length) * 100;
  return (
    <div className="mb-8">
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-mist">
        <div
          className="admin-progress-fill h-full rounded-full bg-gradient-to-r from-gold to-[#ffd84a]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ol className="grid gap-2 sm:grid-cols-4">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={!onSelect || index > current}
                onClick={() => onSelect?.(index)}
                className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition ${
                  active
                    ? "bg-navy text-white shadow-md"
                    : done
                      ? "bg-gold/20 text-navy"
                      : "bg-mist/80 text-slate"
                } ${onSelect && index <= current ? "cursor-pointer hover:-translate-y-0.5" : ""}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                    active
                      ? "admin-pulse-ring bg-gold text-navy"
                      : done
                        ? "bg-navy text-gold"
                        : "bg-white text-slate"
                  }`}
                >
                  {done ? "OK" : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold leading-snug">
                    {step.label}
                  </span>
                  {step.hint ? (
                    <span
                      className={`mt-0.5 block text-xs font-semibold ${
                        active ? "text-white/70" : "text-slate"
                      }`}
                    >
                      {step.hint}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function CoachNote({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 flex gap-3 rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/15 via-white to-mist px-4 py-3.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-extrabold uppercase tracking-wider text-gold">
        Tip
      </span>
      <p className="text-sm font-semibold leading-relaxed text-navy">
        {children}
      </p>
    </div>
  );
}
