"use client";

import { useState } from "react";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { CmsManager } from "@/components/admin/CmsManager";

export function CmsDesk() {
  const [tab, setTab] = useState<"stories" | "categories">("stories");

  return (
    <>
      <div
        role="tablist"
        aria-label="Stories desk"
        className="mb-6 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-[#d5dceb]"
      >
        {(
          [
            { id: "stories", label: "Write & publish" },
            { id: "categories", label: "Categories" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-extrabold transition ${
                active
                  ? "bg-navy text-gold shadow-sm"
                  : "text-navy/70 hover:bg-mist hover:text-navy"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tab === "stories" ? <CmsManager /> : <CategoriesManager />}
    </>
  );
}
