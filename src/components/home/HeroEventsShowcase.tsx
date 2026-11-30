import React from "react";
import {
  MessagesSquare,
  Mic,
  Music,
  Presentation,
  Users,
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
    case "users":
      return <Users className={iconClass} aria-hidden="true" />;
    case "utensils":
      return <UtensilsCrossed className={iconClass} aria-hidden="true" />;
  }
}

/**
 * Purely informational hero strip displaying the 6 conference event highlights in a single row.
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
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5 lg:gap-3"
      >
        {EVENT_HIGHLIGHTS.map((item, idx) => {
          return (
            <li
              key={item.id}
              style={{ animationDelay: `${120 + idx * 75}ms` }}
              className="animate-fade-up motion-reduce:animate-none rounded-2xl bg-navy-dark/55 border border-gold/25 hover:border-gold/35 shadow-[0_8px_24px_rgba(7,30,54,0.35)] backdrop-blur-sm px-1.5 py-2.5 sm:px-2 sm:py-3.5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[78px] sm:min-h-[92px] cursor-default select-none"
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gold/15 border border-gold/45 shadow-[0_0_14px_rgba(242,207,116,0.22)] flex items-center justify-center shrink-0">
                <EventHighlightIcon icon={item.icon} />
              </div>
              <span className="text-[10px] sm:text-[11px] lg:text-xs font-heading font-bold text-white leading-tight">
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
