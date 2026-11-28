import React from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function PageHeader({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="relative bg-navy text-white overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/images/ocean-hero.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/95 to-navy-light/90" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14 lg:py-16 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-8">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
            {kicker}
          </p>
          <h1 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-heading font-extrabold tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed text-justify">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-center self-start sm:self-center rounded-full bg-white/5 p-1.5 sm:p-2 border border-gold/30 shadow-lg">
          <BrandLogo
            variant="dept"
            size="md"
            surface="dark"
            shine
            subtleGlow
            displayWidth={76}
            displayHeight={76}
            className="sm:hidden"
          />
          <BrandLogo
            variant="dept"
            size="lg"
            surface="dark"
            shine
            subtleGlow
            displayWidth={112}
            displayHeight={112}
            className="hidden sm:inline-flex"
          />
        </div>
      </div>
      <div className="relative h-1 w-full bg-gold-gradient" />
    </section>
  );
}
