import React from "react";
import {
  MessagesSquare,
  Mic,
  Music,
  Presentation,
  UtensilsCrossed,
} from "lucide-react";
import { EVENT_HIGHLIGHTS, type EventIconName } from "@/data/events";

function EventHighlightIcon({ icon }: { icon: EventIconName }) {
  const iconClass = "w-4 h-4 sm:w-[18px] sm:h-[18px] text-gold-light";
  switch (icon) {
    case "mic":
      return <Mic className={iconClass} aria-hidden="true" />;
    case "messages":
      return <MessagesSquare className={iconClass} aria-hidden="true" />;
    case "presentation":
      return <Presentation className={iconClass} aria-hidden="true" />;
    case "music":
      return <Music className={iconClass} aria-hidden="true" />;
    case "utensils":
      return <UtensilsCrossed className={iconClass} aria-hidden="true" />;
  }
}

/**
 * Purely informational hero strip displaying the 5 conference event highlights.
 * Non-interactive, staggered fade-up with prefers-reduced-motion support.
 */
export function HeroEventsShowcase() {
  return (
    <div className="w-full space-y-2.5 sm:space-y-3">
      <p className="text-[11px] sm:text-xs font-heading font-bold tracking-[0.24em] uppercase text-gold-light text-center lg:text-left">
        Event Highlights
      </p>

      <ul
        aria-label="Conference event highlights"
        className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-6 lg:grid-cols-5 gap-2.5 sm:gap-3.5"
      >
        {EVENT_HIGHLIGHTS.map((item, idx) => {
          const layoutSpan =
            idx === 4
              ? "min-[480px]:col-span-2 md:col-span-2 lg:col-span-1"
              : idx === 3
                ? "col-span-1 md:col-span-2 md:col-start-2 lg:col-span-1 lg:col-start-auto"
                : "col-span-1 md:col-span-2 lg:col-span-1";

          return (
            <li
              key={item.id}
              style={{ animationDelay: `${120 + idx * 75}ms` }}
              className={`${layoutSpan} animate-fade-up motion-reduce:animate-none rounded-2xl bg-navy-dark/55 border border-gold/25 hover:border-gold/35 shadow-[0_8px_24px_rgba(7,30,54,0.35)] backdrop-blur-sm px-2.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center gap-2 min-h-[82px] sm:min-h-[98px] cursor-default select-none`}
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gold/15 border border-gold/45 shadow-[0_0_14px_rgba(242,207,116,0.22)] flex items-center justify-center shrink-0">
                <EventHighlightIcon icon={item.icon} />
              </div>
              <span className="text-[11px] sm:text-xs font-heading font-bold text-white leading-snug whitespace-nowrap">
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
