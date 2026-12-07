import Image from "next/image";
import { universityOverview } from "@/lib/about";
import type { AboutRecognitionsText } from "@/lib/cms/site-sections/about";
import { AboutIcon } from "./AboutIcon";

export function UniversityRecognitions({
  content,
}: {
  content: AboutRecognitionsText;
}) {
  return (
    <section aria-labelledby="university-recognitions">
      <h2
        id="university-recognitions"
        className="border-b-2 border-gold pb-3 font-serif text-[1.85rem] leading-tight tracking-tight text-navy"
      >
        {content.heading}
      </h2>
      <p className="mt-4 max-w-prose leading-relaxed text-slate">
        {content.intro}{" "}
        <a
          href="#clark-records"
          className="font-semibold text-royal underline underline-offset-4"
        >
          {content.recordsLinkLabel}
        </a>
        .
      </p>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {content.items.map(({ org, logo, title }, index) => (
          <li
            key={`${title}-${index}`}
            className="flex min-w-0 flex-col items-start rounded-lg border border-line bg-white p-3 sm:p-4"
          >
            <p className="text-xs leading-snug font-bold tracking-wide text-royal">
              {org}
            </p>
            <div className="relative my-4 h-17 w-full sm:h-20">
              {logo ? (
                <Image
                  src={logo}
                  alt=""
                  fill
                  unoptimized={logo.startsWith("http")}
                  sizes="96px"
                  className="object-contain"
                />
              ) : null}
            </div>
            <p className="text-sm leading-snug font-semibold text-navy">
              {title}
            </p>
          </li>
        ))}
      </ul>

      <a
        href={universityOverview}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-royal underline underline-offset-4"
      >
        {content.overviewLinkLabel}
        <AboutIcon name="external" className="size-3.5 shrink-0" />
      </a>
    </section>
  );
}
