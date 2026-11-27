import React from "react";
import type { Metadata } from "next";
import { Award, Building2, Sparkles, Users } from "lucide-react";
import { ADVISORY_MEMBERS, PATRONS, getMemberInitials } from "@/data/committees";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Committees",
  description:
    "Patrons, Advisory Committee (28 distinguished leaders), Organising, and Technical Committees for GEOCON-2026.",
};

export default function CommitteesPage() {
  return (
    <div className="bg-ice-soft/50">
      <PageHeader
        kicker="Governance & Leadership"
        title="Committees"
        subtitle="Academic and institutional leadership guiding the Golden Jubilee Conference on Geosciences at CUSAT."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12 sm:space-y-16">
        {/* Patrons — Executive Navy & Gold Feature Cards */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                Chief Institutional Leadership
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Award className="w-6 h-6 text-gold shrink-0" />
                Patrons
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-navy text-gold px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider">
              {PATRONS.length} Patrons
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {PATRONS.map((patron) => (
              <div
                key={patron.name}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-navy-light text-white p-6 sm:p-8 border border-gold/40 shadow-card flex items-center gap-4 sm:gap-6"
              >
                <div className="absolute top-0 inset-x-0 h-1 bg-gold-gradient" />
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gold/15 border-2 border-gold/60 text-gold font-heading font-extrabold text-lg sm:text-xl flex items-center justify-center shrink-0 shadow-inner">
                  {getMemberInitials(patron.name)}
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-block rounded-full bg-gold text-navy px-2.5 py-0.5 text-[10px] font-heading font-extrabold uppercase tracking-widest">
                    Patron
                  </span>
                  <h3 className="text-lg sm:text-xl font-heading font-extrabold text-white leading-snug">
                    {patron.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-200 font-medium">
                    {patron.designation}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Advisory Committee — Editorial Grid */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                National &amp; Institutional Experts
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Users className="w-6 h-6 text-teal shrink-0" />
                Advisory Committee
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-white border border-ice-border text-navy px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider shadow-sm">
              {ADVISORY_MEMBERS.length} Members
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {ADVISORY_MEMBERS.map((member, index) => (
              <div
                key={member.name}
                className="group relative bg-white rounded-2xl p-5 border border-ice-border border-l-4 border-l-gold shadow-soft hover:shadow-card transition-all duration-200 flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-ice-soft border border-ice-border text-navy font-heading font-extrabold text-xs flex flex-col items-center justify-center shrink-0 group-hover:bg-navy group-hover:text-gold transition-colors">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-heading font-extrabold text-navy text-sm sm:text-base leading-snug">
                    {member.name}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {member.designation}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Organising & Technical Committees */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-ice flex items-center justify-center text-teal shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
                Organising Committee
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              Department of Marine Geology and Geophysics, School of Marine Sciences, Cochin
              University of Science and Technology (CUSAT), Kochi, in collaboration with the
              CUSAT-NCPOR Centre for Polar Sciences, NCPOR (Goa), INCOIS (Hyderabad), and NCESS
              (Thiruvananthapuram).
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-ice flex items-center justify-center text-gold-dark shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
                Technical Committee
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              As stated in the GEOCON-2026 Call for Abstracts, the Technical Committee reviews all
              submitted abstracts for scientific merit and content and finalises the technical
              programme and oral/poster assignments.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
