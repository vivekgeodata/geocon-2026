import React from "react";
import { INSTITUTIONAL_LOGOS } from "@/data/conference";

const LOGO_SUBTITLES: Record<string, string> = {
  cusat: "Cochin University of Science & Technology",
  sms: "CUSAT · Kochi",
  "cusat-ncpor": "Centre for Polar Sciences",
  ncpor: "National Centre for Polar & Ocean Research",
};

export function InstitutionalLogos({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`bg-white/95 backdrop-blur-md rounded-2xl shadow-card border border-ice-border ${
        compact ? "p-3 sm:p-4" : "p-3.5 sm:p-5"
      } ${className}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {INSTITUTIONAL_LOGOS.map((logo) => (
          <div
            key={logo.id}
            title={logo.name}
            className="group flex items-center gap-3 rounded-xl bg-ice-soft/70 hover:bg-ice border border-ice-border/80 px-3 py-2.5 transition"
          >
            <div
              className={`shrink-0 rounded-lg bg-white border border-ice-border/70 p-1 flex items-center justify-center shadow-sm ${
                compact ? "w-11 h-11" : "w-12 h-12 sm:w-14 sm:h-14"
              }`}
            >
              <img
                src={logo.src}
                alt={logo.name}
                className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 text-left">
              <div className="font-heading font-extrabold text-navy text-xs sm:text-[13px] leading-tight">
                {logo.shortLabel}
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                {LOGO_SUBTITLES[logo.id] || logo.name}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
