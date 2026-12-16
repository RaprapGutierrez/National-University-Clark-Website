import Image from "next/image";
import { universityOverview } from "@/lib/about";
import { AboutIcon } from "./AboutIcon";

type Member = { name: string; role: string; portrait: string };

function portraitSrc(src: string) {
  return src.replace(/\.png$/i, ".webp");
}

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
    <section aria-labelledby="university-board" className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2
          id="university-board"
          className="font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]"
        >
          {heading}
        </h2>
        <span
          aria-hidden="true"
          className="h-px min-w-[4rem] flex-1 bg-gradient-to-r from-[#d8d4c7] to-transparent"
        />
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
        {members.map((member) => (
          <BoardCard key={member.name} member={member} />
        ))}
      </ul>

      <a
        href={universityOverview}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#24477b] underline decoration-[#24477b]/35 underline-offset-4 hover:decoration-current"
      >
        {linkLabel}
        <AboutIcon name="external" className="size-3.5 shrink-0" />
      </a>
    </section>
  );
}

function BoardCard({ member }: { member: Member }) {
  const src = portraitSrc(member.portrait);

  return (
    <li className="flex h-full flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-navy shadow-[0_18px_40px_-24px_rgba(16,31,85,0.55)] ring-1 ring-[#101f55]/10">
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            unoptimized={src.startsWith("http")}
            sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 46vw"
            className="object-cover object-[center_12%] transition-transform duration-500 hover:scale-[1.03] motion-reduce:transform-none"
          />
        ) : null}
      </div>
      <div className="mt-3 min-h-[4.25rem]">
        <h3 className="text-[0.95rem] leading-snug font-bold text-[#101f55]">
          {member.name}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#475264]">
          {member.role}
        </p>
      </div>
    </li>
  );
}
