import React from "react";
import type { Metadata } from "next";
import { ABOUT_COPY } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";
import { BrandLogo } from "@/components/ui/BrandLogo";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "About Cochin University of Science and Technology (CUSAT), the School of Marine Sciences, and the Department of Marine Geology and Geophysics.",
};

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        kicker="GEOCON-2026 · Academic Heritage"
        title="About Us"
        subtitle="Over five decades of excellence in marine geology, geophysics, oceanography, and polar sciences along the Arabian Sea coast in Kochi."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14 space-y-10 sm:space-y-16">
        {/* CUSAT Campus Feature */}
        <section className="space-y-6 sm:space-y-8">
          <div className="rounded-3xl overflow-hidden shadow-card border border-ice-border">
            <img
              src="/images/cusat-campus.jpeg"
              alt="Cochin University of Science and Technology (CUSAT) campus"
              className="w-full h-48 sm:h-96 object-cover"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-ice-border shadow-soft space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-ice-soft border border-ice-border p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src="/images/logos/cusat.png"
                    alt="CUSAT logo"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <h2 className="text-lg sm:text-2xl font-heading font-extrabold text-teal leading-snug">
                  {ABOUT_COPY.cusat.title}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base text-justify">
                {ABOUT_COPY.cusat.body}
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-ice-soft border border-ice-border p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src="/images/logos/Marinesciences.jpg"
                    alt="School of Marine Sciences logo"
                    className="max-h-full max-w-full object-contain rounded-full"
                  />
                </div>
                <h2 className="text-lg sm:text-2xl font-heading font-extrabold text-teal leading-snug">
                  {ABOUT_COPY.school.title}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base text-justify">
                {ABOUT_COPY.school.body}
              </p>
            </div>
          </div>
        </section>

        {/* Department of Marine Geology and Geophysics + 1976 / 1992 / 2026 Timeline */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
                Host Department &middot; Golden Jubilee (1976–2026)
              </p>
              <h2 className="text-3xl font-heading font-extrabold text-navy">
                {ABOUT_COPY.department.title}
              </h2>
            </div>
            <BrandLogo variant="dept" size="md" surface="light" displayWidth={76} displayHeight={76} className="self-start sm:self-center shadow-soft" />
          </div>

          <div className="rounded-3xl overflow-hidden shadow-card border border-ice-border">
            <img
              src="/images/marine-sciences-campus.jpeg"
              alt="Department of Marine Geology and Geophysics lakeside campus"
              className="w-full h-56 sm:h-80 object-cover"
            />
          </div>

          <div className="space-y-4 text-slate-700 leading-relaxed text-sm sm:text-base text-justify">
            {ABOUT_COPY.department.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>

          {/* Timeline Cards matching Brochure Page 3 */}
          <div className="pt-4">
            <h3 className="text-sm font-heading font-bold tracking-[0.2em] uppercase text-navy mb-4 sm:mb-5">
              Departmental Timeline
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {ABOUT_COPY.department.milestones.map((m) => (
                <div
                  key={m.year}
                  className={`rounded-2xl sm:rounded-3xl p-4 sm:p-8 flex md:block items-center gap-4 transition ${
                    m.featured
                      ? "bg-navy text-white shadow-card"
                      : "bg-ice text-navy border border-ice-border"
                  }`}
                >
                  <div
                    className={`text-3xl sm:text-5xl font-heading font-extrabold shrink-0 ${
                      m.featured ? "text-gold" : "text-teal"
                    }`}
                  >
                    {m.year}
                  </div>
                  <p
                    className={`md:mt-3 text-sm sm:text-base font-medium leading-snug ${
                      m.featured ? "text-slate-100" : "text-slate-700"
                    }`}
                  >
                    {m.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
