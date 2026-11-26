import React from "react";
import { INSTITUTIONAL_LOGOS } from "@/data/conference";

export function InstitutionalLogos({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-card border border-ice-border/80 ${
        compact ? "px-4 py-3" : "px-6 py-4 sm:px-8 sm:py-5"
      } ${className}`}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-center justify-items-center">
        {INSTITUTIONAL_LOGOS.map((logo) => (
          <div
            key={logo.id}
            title={logo.name}
            className="group flex flex-col items-center justify-center text-center"
          >
            <img
              src={logo.src}
              alt={`${logo.name} logo placeholder`}
              className={`${
                compact ? "h-14 w-14 sm:h-16 sm:w-16" : "h-16 w-16 sm:h-20 sm:w-20"
              } object-contain transition-transform duration-200 group-hover:scale-105`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
