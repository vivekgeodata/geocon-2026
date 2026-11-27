import React from "react";
import { INSTITUTIONAL_LOGOS } from "@/data/conference";

export function InstitutionalLogos({
  compact = false,
  variant = "dark",
  className = "",
}: {
  compact?: boolean;
  variant?: "dark" | "light";
  className?: string;
}) {
  const isDark = variant === "dark";

  return (
    <div
      className={`rounded-3xl backdrop-blur-md transition-all ${
        isDark
          ? "bg-navy-dark/55 border border-gold/30 shadow-[0_12px_40px_rgba(7,30,54,0.45)]"
          : "bg-ice-soft/90 border border-ice-border shadow-card"
      } ${compact ? "p-3.5 sm:p-5" : "p-4 sm:p-6"} ${className}`}
    >
      {!compact && (
        <div className="flex items-center justify-center gap-3 mb-3.5 sm:mb-4">
          <span className="h-px w-8 bg-gold/60" />
          <p
            className={`text-[10px] sm:text-xs font-heading font-bold uppercase tracking-[0.24em] text-center ${
              isDark ? "text-gold-light" : "text-teal"
            }`}
          >
            Organising &amp; Supporting Institutions
          </p>
          <span className="h-px w-8 bg-gold/60" />
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <p
            className={`text-[10px] font-heading font-bold uppercase tracking-[0.22em] text-center ${
              isDark ? "text-gold-light" : "text-teal"
            }`}
          >
            Jointly Organised By
          </p>
          <div
            className={`grid grid-cols-2 sm:flex sm:flex-wrap items-stretch justify-center ${
              compact ? "gap-2 sm:gap-3" : "gap-2.5 sm:gap-3.5"
            }`}
          >
            {INSTITUTIONAL_LOGOS.filter((l) => l.group === "organiser").map((logo, idx) => (
              <div
                key={logo.id}
                title={logo.name}
                style={{ animationDelay: `${idx * 140}ms` }}
                className={`group animate-logo-float flex flex-col items-center justify-center text-center rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
                  isDark
                    ? "bg-white/[0.07] hover:bg-white/[0.15] border-white/15 hover:border-gold/60 hover:shadow-[0_8px_24px_rgba(200,150,46,0.22)]"
                    : "bg-white hover:bg-ice border-ice-border hover:border-teal/50 shadow-soft hover:shadow-card"
                } ${
                  compact
                    ? "w-full sm:w-[116px] px-2 py-2 sm:py-2.5"
                    : "w-full sm:w-[124px] px-2 sm:px-2.5 py-2.5 sm:py-3"
                }`}
              >
                <div
                  className={`rounded-full bg-white p-1 flex items-center justify-center shadow-sm ring-2 transition-all duration-300 ${
                    isDark
                      ? "ring-gold/35 group-hover:ring-gold"
                      : "ring-ice-border group-hover:ring-teal"
                  } ${compact ? "w-11 h-11 sm:w-12 sm:h-12" : "w-12 h-12 sm:w-14 sm:h-14"}`}
                >
                  <img
                    src={logo.src}
                    alt={logo.name}
                    className="w-full h-full object-contain rounded-full transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="mt-2 min-w-0 w-full">
                  <div
                    className={`font-heading font-extrabold leading-snug break-words ${
                      compact ? "text-[10px]" : "text-[11px] sm:text-xs"
                    } ${isDark ? "text-white" : "text-navy"}`}
                  >
                    {logo.shortLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-white/10">
          <p
            className={`text-[10px] font-heading font-bold uppercase tracking-[0.22em] text-center ${
              isDark ? "text-gold-light" : "text-teal"
            }`}
          >
            Funded By
          </p>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch justify-center gap-2 sm:gap-3">
            {INSTITUTIONAL_LOGOS.filter((l) => l.group === "funder").map((logo, idx) => (
              <div
                key={logo.id}
                title={logo.name}
                style={{ animationDelay: `${(idx + 7) * 140}ms` }}
                className={`group animate-logo-float flex flex-col items-center justify-center text-center rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
                  isDark
                    ? "bg-white/[0.07] hover:bg-white/[0.15] border-white/15 hover:border-gold/60 hover:shadow-[0_8px_24px_rgba(200,150,46,0.22)]"
                    : "bg-white hover:bg-ice border-ice-border hover:border-teal/50 shadow-soft hover:shadow-card"
                } w-full sm:w-[116px] px-2 py-2 sm:py-2.5`}
              >
                <div
                  className={`rounded-full bg-white p-1 flex items-center justify-center shadow-sm ring-2 transition-all duration-300 ${
                    isDark
                      ? "ring-gold/35 group-hover:ring-gold"
                      : "ring-ice-border group-hover:ring-teal"
                  } w-11 h-11 sm:w-12 sm:h-12`}
                >
                  <img
                    src={logo.src}
                    alt={logo.name}
                    className="w-full h-full object-contain rounded-full transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="mt-2 min-w-0 w-full">
                  <div
                    className={`font-heading font-extrabold leading-snug break-words text-[10px] ${
                      isDark ? "text-white" : "text-navy"
                    }`}
                  >
                    {logo.shortLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
