import Image from "next/image";
import { universityOverview } from "@/lib/about";
import { AboutIcon } from "./AboutIcon";

type Member = { name: string; role: string; portrait: string };

export function UniversityBoard({
  heading,
  members,
  linkLabel,
}: {
  heading: string;
  members: Member[];
  linkLabel: string;
}) {
  return (
    <section aria-labelledby="university-board">
      <h2
        id="university-board"
        className="mb-6 border-b border-[#d8d4c7] pb-4 font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]"
      >
        {heading}
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {members.map(({ name, role, portrait }, index) => {
          const featured = index < 3;
          return (
            <li
              key={`${name}-${index}`}
              className={`flex flex-col items-center text-center ${
                featured ? "sm:col-span-1" : ""
              }`}
            >
              <div
                className={`relative mx-auto flex w-full items-end justify-center ${
                  featured ? "max-w-[8.5rem] sm:max-w-[9.5rem]" : "max-w-[7.5rem] sm:max-w-[8.25rem]"
                }`}
              >
                {portrait ? (
                  <Image
                    src={portrait.replace(/\.webp$/i, ".png")}
                    alt=""
                    width={featured ? 304 : 264}
                    height={featured ? 304 : 264}
                    unoptimized={portrait.startsWith("http")}
                    sizes={
                      featured
                        ? "(min-width: 640px) 152px, 136px"
                        : "(min-width: 640px) 132px, 120px"
                    }
                    className="h-auto w-full object-contain object-bottom"
                  />
                ) : (
                  <div className="aspect-square w-full rounded-full bg-[#e8eef8]" />
                )}
              </div>
              <h3 className="mt-3 max-w-[12rem] text-sm leading-snug font-bold text-[#101f55]">
                {name}
              </h3>
              <p className="mt-1 max-w-[12rem] text-xs leading-relaxed text-[#475264]">
                {role}
              </p>
            </li>
          );
        })}
      </ul>
      <a
        href={universityOverview}
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-[#24477b] underline decoration-[#24477b]/35 underline-offset-4 hover:decoration-current"
      >
        {linkLabel}
        <AboutIcon name="external" className="size-3.5 shrink-0" />
      </a>
    </section>
  );
}
