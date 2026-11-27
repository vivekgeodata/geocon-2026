import React from "react";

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
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14 lg:py-16">
        <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
          {kicker}
        </p>
        <h1 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-heading font-extrabold tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-slate-200 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      <div className="relative h-1 w-full bg-gold-gradient" />
    </section>
  );
}
