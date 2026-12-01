import Image from "next/image";

// Student Life "Four ways in" panels.
// Each panel shows an illustration made in Canva, stored in /public/life.
// Keys are the page slugs.

const images: Record<string, string> = {
  organizations: "/life/organization.png",
  sports: "/life/sports.png",
  events: "/life/events.png",
  services: "/life/services.png",
};

// Each panel has its own color
const backgrounds: Record<string, string> = {
  organizations: "bg-sky-500",
  sports: "bg-orange-500",
  events: "bg-fuchsia-600",
  services: "bg-emerald-500",
};

const sheet =
  "relative w-full max-w-[19rem] -rotate-2 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-black/5 transition-transform duration-300 group-hover:rotate-0 motion-reduce:transform-none";

function ImageVisual({ src }: { src: string }) {
  return (
    <div className={sheet}>
      <Image
        src={src}
        alt=""
        width={800}
        height={800}
        className="h-auto w-full scale-110 object-contain"
      />
    </div>
  );
}

export function LifePanel({ slug, index }: { slug: string; index: number }) {
  const src = images[slug];
  const bg = backgrounds[slug] ?? "bg-royal";
  const num = String(index + 1).padStart(2, "0");
  return (
    <div
      className={`group relative isolate flex min-h-[320px] items-center justify-center overflow-hidden rounded-3xl border-2 border-gold p-8 shadow-lg ${bg}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/15"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-10 h-44 w-44 rotate-45 bg-black/10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-10 top-8 h-3 w-3 rounded-full bg-gold"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 left-10 h-2.5 w-2.5 rotate-45 bg-white/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-6 top-3 select-none text-7xl font-extrabold text-white/20"
      >
        {num}
      </span>
      {src && (
        <div aria-hidden="true" className="relative flex w-full justify-center">
          <ImageVisual src={src} />
        </div>
      )}
    </div>
  );
}
