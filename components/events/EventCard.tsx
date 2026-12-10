import Image from "next/image";
import { Icon } from "@/components/Icon";
import { CommentThread } from "@/components/comments/CommentThread";
import ImageLightbox from "@/components/events/ImageLightbox";
import AutoCarousel from "@/components/events/AutoCarousel";
import { eventStatus, type EventPost } from "@/lib/events";

const MONTHS: Record<string, string> = {
  january: "Jan",
  february: "Feb",
  march: "Mar",
  april: "Apr",
  may: "May",
  june: "Jun",
  july: "Jul",
  august: "Aug",
  september: "Sep",
  october: "Oct",
  november: "Nov",
  december: "Dec",
};

/** Pulls "Dec" and "1" out of dates like "December 1–4, 2026". Returns null if there is no month and day. */
function dateBadge(date?: string) {
  if (!date) return null;
  const match = date.match(/([A-Za-z]+)\s+(\d{1,2})/);
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  if (!month) return null;
  return { month, day: match[2] };
}

export default function EventCard({
  event,
  featured = false,
  compact = false,
}: {
  event: EventPost;
  featured?: boolean;
  /** Shorter body for dense upcoming grids */
  compact?: boolean;
}) {
  const status = eventStatus(event);
  const upcoming = status === "upcoming";
  const today = status === "today";
  const done = status === "done";
  const dark = featured || upcoming || today;
  const body = compact ? event.body.slice(0, 2) : event.body;
  const badge = dateBadge(event.date);
  const images = (event.images ?? []).slice(0, featured ? 4 : 2);
  const hasImages = images.length > 0;
  const videoOnly = !hasImages && !!event.video && !event.videoSrc;
  // Registration buttons make no sense once the event is over
  const links = done ? [] : (event.links ?? []);

  // This event shows an auto-playing carousel (main picture + all gallery photos)
  // in the picture column instead of the thumbnail and the photo gallery dropdown.
  const isCarousel = event.slug === "christmas-tree-lighting-ceremony";
  const galleryItems = [
    ...(event.images ?? []),
    ...(event.gallery ?? []).flatMap((g) => g.items),
  ];
  const showCarousel = isCarousel && galleryItems.length > 0;

  return (
    <article
      id={event.slug}
      data-cms-post={`event:${event.slug}`}
      className={`scroll-mt-[var(--site-header-offset)] overflow-hidden ${
        featured
          ? "rounded-[1.75rem] border-2 border-gold bg-navy text-white shadow-2xl"
          : dark
            ? "rounded-[1.35rem] border border-gold/70 bg-navy text-white shadow-lg"
            : "rounded-[1.35rem] border border-line bg-white text-slate shadow-[0_18px_44px_-32px_rgba(31,47,122,0.55)]"
      }`}
    >
      <div
        className={`grid gap-6 p-5 sm:gap-8 sm:p-7 ${
          hasImages || videoOnly || showCarousel
            ? featured
              ? "lg:grid-cols-[1.1fr_0.9fr]"
              : "lg:grid-cols-[1fr_0.85fr]"
            : ""
        }`}
      >
        {/* Text side */}
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            {badge && (
              <div
                aria-hidden="true"
                className={`w-14 shrink-0 overflow-hidden rounded-xl text-center shadow-md sm:w-16 ${
                  dark
                    ? "bg-white text-navy"
                    : done
                      ? "bg-slate text-white"
                      : "bg-navy text-white"
                }`}
              >
                <p
                  className={`py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                    done ? "bg-white/30 text-white" : "bg-gold text-navy"
                  }`}
                >
                  {badge.month}
                </p>
                <p className="py-1 text-2xl font-extrabold leading-none sm:text-3xl">
                  {badge.day}
                </p>
              </div>
            )}
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${
                  today
                    ? "bg-gold text-navy ring-4 ring-gold/30"
                    : done
                      ? "bg-slate/15 text-slate"
                      : dark
                        ? "bg-gold text-navy"
                        : "bg-navy/10 text-navy"
                }`}
              >
                {today && (
                  <span aria-hidden="true" className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-navy/60 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2 rounded-full bg-navy" />
                  </span>
                )}
                {done && (
                  <svg
                    viewBox="0 0 24 24"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
                {today ? "Happening today" : done ? "Done" : event.tag}
              </span>
              <h3
                className={`mt-2 font-extrabold leading-tight ${
                  featured
                    ? "text-2xl text-gold sm:text-3xl"
                    : dark
                      ? "text-xl text-gold sm:text-2xl"
                      : "text-xl text-navy sm:text-2xl"
                }`}
              >
                {event.title}
              </h3>
            </div>
          </div>

          {(event.date || event.venue) && (
            <ul
              className={`mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold ${
                dark ? "text-white/90" : "text-royal"
              }`}
            >
              {event.date && (
                <li className="inline-flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4 shrink-0 text-gold"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                  </svg>
                  {event.date}
                </li>
              )}
              {event.venue && (
                <li className="inline-flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4 shrink-0 text-gold"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  {event.venue}
                </li>
              )}
            </ul>
          )}

          <div
            className={`mt-5 space-y-3 leading-relaxed ${
              featured
                ? "text-base text-white/90"
                : dark
                  ? "text-white/85"
                  : "text-slate"
            }`}
          >
            {body.map((para, k) => (
              <p key={k}>{para}</p>
            ))}
            {compact && event.body.length > 2 && (
              <p className={dark ? "text-white/60" : "text-slate/70"}>…</p>
            )}
          </div>

          {event.videoSrc && (
            <video
              controls
              playsInline
              preload="metadata"
              src={event.videoSrc}
              className="mt-5 w-full rounded-2xl border-2 border-gold bg-black"
            />
          )}

          {(links.length > 0 || event.video) && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {event.video && (
                <a
                  href={event.video}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-navy shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  Watch on Facebook
                  <Icon name="external" className="size-3.5" />
                </a>
              )}
              {links.map((l, i) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold transition hover:-translate-y-0.5 ${
                    dark
                      ? i === 0 && !event.video
                        ? "bg-gold text-navy shadow-sm hover:shadow-md"
                        : "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"
                      : "bg-navy text-white hover:bg-royal"
                  }`}
                >
                  {l.label}
                  <Icon name="external" className="size-3.5" />
                </a>
              ))}
            </div>
          )}

          {((event.credits && event.credits.length > 0 && !compact) ||
            (event.hashtags && event.hashtags.length > 0)) && (
            <div
              className={`mt-6 border-t pt-4 ${
                dark ? "border-white/15" : "border-line"
              }`}
            >
              {event.credits && event.credits.length > 0 && !compact && (
                <div
                  className={`space-y-0.5 text-xs ${
                    dark ? "text-white/65" : "text-slate"
                  }`}
                >
                  {event.credits.map((c) => (
                    <p key={c}>{c}</p>
                  ))}
                </div>
              )}
              {event.hashtags && event.hashtags.length > 0 && (
                <p
                  className={`mt-2 text-xs font-semibold ${
                    dark ? "text-gold" : "text-royal"
                  }`}
                >
                  {event.hashtags.join(" ")}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pictures: carousel for the tree lighting, otherwise the normal thumbnails.
            Click opens a modal, not a new tab. */}
        {showCarousel ? (
          <div className="min-w-0 content-start">
            <AutoCarousel
              items={galleryItems}
              dark={dark}
              aspectClass="aspect-square"
            />
          </div>
        ) : hasImages ? (
          <div className="grid grid-cols-2 content-start gap-3">
            {images.map((img, i) => {
              const big = images.length !== 2 && i === 0;
              return (
                <ImageLightbox
                  key={img.src}
                  src={img.src}
                  alt={img.alt}
                  className={`group block w-full overflow-hidden rounded-2xl border-2 border-gold bg-white text-left shadow-md ${
                    big ? "col-span-2" : ""
                  }`}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    width={800}
                    height={1000}
                    sizes={
                      big
                        ? "(min-width: 1024px) 420px, 100vw"
                        : "(min-width: 1024px) 210px, 50vw"
                    }
                    draggable={false}
                    className={`h-auto w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none ${
                      done ? "grayscale-[35%]" : ""
                    }`}
                  />
                </ImageLightbox>
              );
            })}
          </div>
        ) : null}

        {/* Video-only posts get a play panel instead of a picture */}
        {videoOnly && event.video && (
          <a
            href={event.video}
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-gold p-6 text-center transition hover:-translate-y-0.5 ${
              dark ? "bg-white/10" : "bg-navy text-white"
            }`}
          >
            <span className="grid size-16 place-items-center rounded-full bg-gold text-navy shadow-lg transition group-hover:scale-110 motion-reduce:transform-none">
              <svg
                viewBox="0 0 24 24"
                className="ml-1 size-7"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span className="text-sm font-bold text-gold">Watch the video</span>
          </a>
        )}
      </div>

      {/* Photo gallery dropdown for every event except the carousel one */}
      {!isCarousel && event.gallery && event.gallery.length > 0 && (
        <details
          className={`group border-t ${
            dark
              ? "border-white/15 open:bg-black/10"
              : "border-line open:bg-mist/40"
          }`}
        >
          <summary
            className={`cursor-pointer list-none px-5 py-4 text-sm font-bold marker:content-none sm:px-7 [&::-webkit-details-marker]:hidden ${
              dark ? "text-gold" : "text-navy"
            }`}
          >
            <span className="flex items-center justify-between gap-3">
              <span>
                View photo gallery
                <span
                  className={`ml-2 text-xs font-semibold ${
                    dark ? "text-white/60" : "text-slate"
                  }`}
                >
                  {event.gallery.reduce((n, g) => n + g.items.length, 0)} photos
                </span>
              </span>
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-full border border-current text-base leading-none transition group-open:rotate-45"
              >
                +
              </span>
            </span>
          </summary>
          <div className="space-y-8 px-5 pb-7 sm:px-7">
            {event.gallery.map((group) => (
              <div key={group.title}>
                <h4
                  className={`text-base font-extrabold ${
                    dark ? "text-white" : "text-navy"
                  }`}
                >
                  {group.title}
                </h4>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {group.items.map((img) => (
                    <figure key={img.src}>
                      <ImageLightbox
                        src={img.src}
                        alt={img.alt}
                        className="relative block aspect-square w-full overflow-hidden rounded-xl border-2 border-gold bg-navy transition hover:-translate-y-0.5"
                      >
                        <Image
                          src={img.src}
                          alt={img.alt}
                          fill
                          sizes="(min-width: 1024px) 230px, 45vw"
                          draggable={false}
                          className="object-cover"
                        />
                      </ImageLightbox>
                      <figcaption
                        className={`mt-1.5 text-xs font-semibold ${
                          dark ? "text-white/70" : "text-slate"
                        }`}
                      >
                        {img.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
      <div className={`px-5 pb-5 sm:px-7 sm:pb-7 ${dark ? "text-navy" : ""}`}>
        <div className={dark ? "rounded-2xl bg-white px-4 py-2" : undefined}>
          <CommentThread slug={event.slug} type="event" />
        </div>
      </div>
    </article>
  );
}
