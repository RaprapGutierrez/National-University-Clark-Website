import Image from "next/image";
import type { AboutValuesText } from "@/lib/cms/site-sections/about";

export function UniversityValues({ content }: { content: AboutValuesText }) {
  const { values, valuesHeading, principlesTitle, principlesText } = content;

  return (
    <section aria-labelledby="core-values">
      <h2 id="core-values" className="mb-5 border-b-2 border-gold pb-3 text-2xl font-extrabold text-navy">
        {valuesHeading}
      </h2>
      <div className="overflow-hidden rounded-xl bg-navy">
        <div className="border-b border-white/20 p-5 text-white sm:px-7 sm:py-6">
          <h3 className="text-lg font-extrabold">{principlesTitle}</h3>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-white/90">
            {principlesText}
          </p>
        </div>
        <dl className="grid gap-px bg-white/25 sm:grid-cols-2 xl:grid-cols-6">
          {values.map(({ name, image, description }, index) => (
            <div key={`${name}-${index}`} className={`bg-[#fffdf8] p-5 text-navy sm:px-6 sm:last:col-span-2 xl:last:col-span-3 ${index > 2 ? "xl:col-span-3" : "xl:col-span-2"}`}>
              <dt className="flex items-center gap-3 text-lg font-extrabold">
                <span className="grid size-11 shrink-0 place-items-center rounded-md bg-[#f5edda]">
                  {image ? (
                    <Image src={image} alt="" width={28} height={28} unoptimized={image.startsWith("http")} className="size-7 object-contain" />
                  ) : null}
                </span>
                {name}
              </dt>
              <dd className="mt-3 text-sm leading-relaxed text-[#475264]">{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function GraduateAttributes({ content }: { content: AboutValuesText }) {
  return (
    <section aria-labelledby="graduate-attributes">
      <h2 id="graduate-attributes" className="mb-5 text-2xl font-extrabold text-navy">
        {content.attributesHeading}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {content.attributes.map(({ name, icon }, index) => (
          <li key={`${name}-${index}`} className="flex min-h-16 items-center gap-3 rounded-md border border-line border-l-2 border-l-gold bg-mist px-4 py-3 text-sm leading-snug font-bold text-navy">
            {icon ? (
              <Image src={icon} alt="" width={22} height={22} unoptimized={icon.startsWith("http")} className="size-[22px] shrink-0 object-contain" />
            ) : null}
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
