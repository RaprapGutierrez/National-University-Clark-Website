import Image from "next/image";
import Reveal from "@/components/Reveal";
import { getSiteContent } from "@/lib/cms/site-content";

type PortalAction = {
  label: string;
  href: string;
  tone: "blue" | "gold";
};

function ActionButton({ action }: { action: PortalAction }) {
  const className =
    action.tone === "gold"
      ? "inline-flex min-h-10 items-center justify-center rounded-md bg-[#f0b429] px-5 py-2 text-xs font-bold uppercase tracking-[0.06em] text-white transition active:scale-[0.98] hover:bg-[#e0a61f]"
      : "inline-flex min-h-10 items-center justify-center rounded-md bg-[#2f6fed] px-5 py-2 text-xs font-bold uppercase tracking-[0.06em] text-white transition active:scale-[0.98] hover:bg-[#2563eb]";

  return (
    <a
      href={action.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {action.label}
    </a>
  );
}

export default async function AdmissionsPortalCards() {
  const { cards: saved } = await getSiteContent("admissions-portals");
  const cards = saved.map((c) => {
    const actions: PortalAction[] = [];
    if (c.btn1Label && c.btn1Href) {
      actions.push({ label: c.btn1Label, href: c.btn1Href, tone: "blue" });
    }
    if (c.btn2Label && c.btn2Href) {
      actions.push({ label: c.btn2Label, href: c.btn2Href, tone: "gold" });
    }
    return {
      title: c.title,
      subtitle: c.subtitle,
      body: c.body,
      note: c.note,
      icon: { src: c.iconSrc || "/nu-logo.png", alt: c.title },
      actions,
    };
  });

  return (
    <div data-cms-design-static="home-portals" className="relative z-10 mt-0">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {cards.map((card, i) => (
          <Reveal key={card.title} delay={i * 100} className="h-full">
            <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-3">
                <Image
                  src={card.icon.src}
                  alt={card.icon.alt}
                  width={48}
                  height={48}
                  sizes="48px"
                  loading="lazy"
                  className="size-12 shrink-0 rounded-[12px]"
                />
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-lg font-extrabold leading-snug text-navy">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate">{card.subtitle}</p>
                </div>
              </div>

              <p className="mt-4 flex-1 text-sm leading-relaxed text-slate">
                {card.body}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {card.actions.map((action) => (
                  <ActionButton key={action.label} action={action} />
                ))}
              </div>

              <p className="mt-4 text-xs italic leading-snug text-slate/70">
                *{card.note}
              </p>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
