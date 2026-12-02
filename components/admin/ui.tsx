import type { ReactNode } from "react";
import { Dots } from "@/components/Shapes";

export const fieldClass =
  "mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold text-navy outline-none transition placeholder:font-medium placeholder:text-slate/50 focus:border-royal focus:ring-4 focus:ring-royal/10";

export const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.16em] text-royal";

export const primaryBtnClass =
  "inline-flex items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-extrabold text-navy shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#ffd84a] active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0";

export const secondaryBtnClass =
  "inline-flex items-center justify-center rounded-full border border-navy/12 bg-white px-5 py-2.5 text-sm font-bold text-navy transition hover:border-navy/30 hover:bg-mist active:scale-[0.99] disabled:opacity-60";

export const dangerBtnClass =
  "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50";

export function statusPill(status: string) {
  if (status === "published") {
    return "inline-flex items-center rounded-full bg-navy px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-gold";
  }
  if (status === "draft") {
    return "inline-flex items-center rounded-full bg-mist px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate";
  }
  return "inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate";
}

/** Homepage-style navy banner for inner admin pages. */
export function AdminPageHeader({
  kicker,
  title,
  text,
}: {
  kicker: string;
  title: string;
  text?: string;
  image?: string;
}) {
  return (
    <div className="admin-fade relative mb-8">
      <div
        className="absolute inset-x-0 bottom-0 h-4 bg-gold sm:h-5"
        style={{ clipPath: "polygon(0 35%, 100% 0, 100% 100%, 0 100%)" }}
      />
      <section
        className="relative isolate overflow-hidden border-b-4 border-gold bg-navy text-white sm:border-b-[6px]"
        style={{
          clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 14px), 0 100%)",
        }}
      >
        <svg
          aria-hidden
          viewBox="0 0 2400 600"
          preserveAspectRatio="xMaxYMid slice"
          className="pointer-events-none absolute inset-0 -z-10 hidden h-full w-full select-none lg:block"
        >
          <polygon
            points="1900,0 2400,0 2400,600 1640,600"
            className="fill-royal"
            fillOpacity="0.33"
          />
          <polygon
            points="2400,0 1990,0 2400,360"
            fill="#f5a000"
            fillOpacity="0.94"
          />
          <polygon
            points="2230,0 2310,0 2090,600 2010,600"
            className="fill-gold"
          />
          <polygon
            points="2400,600 2180,600 2400,400"
            className="fill-gold"
          />
        </svg>
        <Dots className="absolute bottom-6 left-6 hidden text-white/15 md:block" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-12">
          <p className="inline-block rounded-full bg-gold/15 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
            {kicker}
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {text ? (
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85">
              {text}
            </p>
          ) : null}
        </div>
      </section>
    </div>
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
      className={`admin-fade relative overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 ${className}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gold/15"
      />
      <div className="relative">{children}</div>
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
    <div className="mb-7">
      {kicker ? (
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-royal">
          {kicker}
        </p>
      ) : null}
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
        {title}
      </h2>
      <div className="mt-3 flex items-center gap-2">
        <span className="h-1.5 w-16 rounded-full bg-gold" />
        <span className="h-1.5 w-3 rounded-full bg-gold/50" />
      </div>
      {text ? (
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate">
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
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-5">{children}</div>
  );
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
