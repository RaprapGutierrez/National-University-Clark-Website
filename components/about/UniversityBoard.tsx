import Image from "next/image";
import { universityOverview } from "@/lib/about";
import { AboutIcon } from "./AboutIcon";

type Member = { name: string; role: string; portrait: string };

function portraitSrc(src: string) {
  // Prefer clean studio webps; fall back if a CMS override uses another path.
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
  const top = members.slice(0, 4);
  const bottom = members.slice(4);

  return (
    <section aria-labelledby="university-board" className="space-y-6">
      <h2
        id="university-board"
        className="border-b border-[#d8d4c7] pb-4 font-serif text-[1.85rem] leading-tight tracking-tight text-[#101f55]"
      >
        {heading}
      </h2>

      <ul className="mx-auto grid max-w-4xl grid-cols-2 gap-5 sm:grid-cols-4 sm:gap-6">
        {top.map((m) => (
          <BoardCard key={m.name} member={m} />
        ))}
      </ul>

      {bottom.length > 0 ? (
        <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6">
          {bottom.map((m) => (
            <BoardCard key={m.name} member={m} />
          ))}
        </ul>
      ) : null}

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
    <li className="flex flex-col items-center text-center">
      <div className="relative aspect-[4/5] w-full max-w-[9.5rem] overflow-hidden rounded-xl bg-[#e8eef8] shadow-sm ring-1 ring-[#d5dceb]">
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            unoptimized={src.startsWith("http")}
            sizes="(min-width: 640px) 152px, 46vw"
            className="object-cover object-[center_18%]"
          />
        ) : null}
      </div>
      <h3 className="mt-3 text-sm leading-snug font-bold text-[#101f55]">
        {member.name}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[#475264]">{member.role}</p>
    </li>
  );
}
