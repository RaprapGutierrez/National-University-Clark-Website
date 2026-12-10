import type { Metadata } from "next";
import Link from "next/link";
import AcademicsBanner from "@/components/AcademicsBanner";
import { searchPublicContent } from "@/lib/cms/search";
import { readSiteSettings } from "@/lib/cms/site-settings";

export const metadata: Metadata = {
  title: "Search | NU Clark",
  description: "Search news, events, and research from National University Clark.",
};

export const revalidate = 30;

const crumbs = [{ label: "Home", href: "/" }, { label: "Search" }];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: raw } = await searchParams;
  const [{ q, items }, settings] = await Promise.all([
    searchPublicContent(raw),
    readSiteSettings(),
  ]);

  return (
    <>
      <AcademicsBanner
        title="Search"
        subtitle={settings.searchHint || "Find campus news, events, and research."}
        label="Campus desk"
        crumbs={crumbs}
        showRule={false}
      />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-5 sm:py-14">
        <form method="get" action="/search" className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="site-search">
            Search the website
          </label>
          <input
            id="site-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={
              settings.searchHint ||
              "Try “scholarship”, “orientation”, or a name"
            }
            className="min-h-12 flex-1 rounded-2xl border border-line bg-white px-4 text-base font-semibold text-navy shadow-sm outline-none ring-gold/40 focus:ring-2"
            autoFocus
          />
          <button
            type="submit"
            className="min-h-12 rounded-full bg-navy px-6 text-sm font-extrabold uppercase tracking-wider text-gold"
          >
            Search
          </button>
        </form>

        {!q ? (
          <p className="mt-10 text-slate">
            Enter at least two characters to search published campus content.
          </p>
        ) : items.length === 0 ? (
          <p className="mt-10 text-slate">
            No results for <span className="font-bold text-navy">“{q}”</span>.
            Try a shorter word or check spelling.
          </p>
        ) : (
          <ul className="mt-10 space-y-4">
            <li className="text-sm font-bold text-slate">
              {items.length} result{items.length === 1 ? "" : "s"} for “{q}”
            </li>
            {items.map((hit) => (
              <li key={`${hit.href}-${hit.title}`}>
                <Link
                  href={hit.href}
                  className="block rounded-3xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-royal">
                    {hit.kind}
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold text-navy">
                    {hit.title}
                  </h2>
                  {hit.excerpt ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate">
                      {hit.excerpt}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
