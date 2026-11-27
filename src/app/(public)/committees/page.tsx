import React from "react";
import type { Metadata } from "next";
import { GOLDEN_JUBILEE_COPY } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Committees",
  description: "Patrons, Advisory, Organising, and Technical Committees for GEOCON-2026.",
};

export default function CommitteesPage() {
  return (
    <div>
      <PageHeader
        kicker="Conference Leadership"
        title="Committees"
        subtitle="Academic and institutional leadership guiding the Golden Jubilee Conference on Geosciences at CUSAT."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <section className="bg-navy text-white rounded-3xl p-8 sm:p-10 shadow-card space-y-8">
          <div className="space-y-5">
            <p className="text-xs font-heading font-bold tracking-[0.25em] uppercase text-gold">
              Patrons
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {GOLDEN_JUBILEE_COPY.patrons.map((p) => (
                <div
                  key={p.name}
                  className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-start gap-4"
                >
                  <span className="mt-1.5 w-4 h-4 rounded-full bg-gold shrink-0" />
                  <div>
                    <h2 className="text-lg font-heading font-extrabold text-white">{p.name}</h2>
                    <p className="text-sm text-slate-300 mt-1">{p.designation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/10" />

          <div className="space-y-5">
            <p className="text-xs font-heading font-bold tracking-[0.25em] uppercase text-gold">
              Advisory Committee
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {GOLDEN_JUBILEE_COPY.advisoryCommittee.map((m) => (
                <div
                  key={m.name}
                  className="bg-white/5 border border-white/10 rounded-2xl p-6 flex items-start gap-4"
                >
                  <span className="mt-1.5 w-4 h-4 rounded-full bg-teal-light shrink-0" />
                  <div>
                    <h2 className="text-lg font-heading font-extrabold text-white">{m.name}</h2>
                    <p className="text-sm text-slate-300 mt-1">{m.designation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-ice rounded-3xl p-7 border border-ice-border space-y-2">
            <h3 className="text-lg font-heading font-extrabold text-navy">
              Organising Committee
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Faculty and researchers from the Department of Marine Geology and Geophysics, School
              of Marine Sciences (CUSAT), CUSAT-NCPOR Centre for Polar Sciences, and National
              Centre for Polar and Ocean Research (NCPOR). Detailed committee roster will be
              published soon.
            </p>
          </div>
          <div className="bg-ice rounded-3xl p-7 border border-ice-border space-y-2">
            <h3 className="text-lg font-heading font-extrabold text-navy">
              Technical Committee
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              The Technical Committee evaluates all submitted abstracts based on scientific merit
              and content, and determines the final Oral and Poster scientific programme across the
              9 focal themes.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
