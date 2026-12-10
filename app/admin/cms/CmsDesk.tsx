"use client";

import { useState } from "react";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { CmsManager } from "@/components/admin/CmsManager";

export function CmsDesk() {
  const [tab, setTab] = useState<"stories" | "categories">("stories");

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: "stories", label: "Write & publish" },
            { id: "categories", label: "Categories" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-extrabold transition ${
              tab === t.id
                ? "bg-navy text-gold"
                : "bg-white text-navy ring-1 ring-navy/10 hover:ring-navy/30"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "stories" ? <CmsManager /> : <CategoriesManager />}
    </>
  );
}
