import Image from "next/image";

// Student Life "Four ways in" panels.
// Each panel shows only the illustration made in Canva, stored in /public/life.
// Keys are the page slugs.

const images: Record<string, string> = {
  organizations: "/life/organization.png",
  sports: "/life/sports.png",
  events: "/life/events.png",
  services: "/life/services.png",
};

export function LifePanel({
  slug,
}: {
  slug: string;
  index?: number; // still accepted so the page doesn't break, but no longer used
}) {
  const src = images[slug];
  if (!src) return null;

  return (
    <div className="group flex h-64 w-full items-center justify-center overflow-hidden">
      <Image
        src={src}
        alt=""
        width={800}
        height={800}
        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
      />
    </div>
  );
}
