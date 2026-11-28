import React from "react";
import type { Metadata } from "next";
import { Award, Building2, Sparkles, Users } from "lucide-react";
import {
  ADVISORY_MEMBERS,
  LOCAL_ORGANISING_COMMITTEE,
  PATRONS,
} from "@/data/committees";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Committees",
  description:
    "Patrons, Advisory Committee (28 distinguished leaders), Local Organising Committee, and Technical Committee for GEOCON-2026.",
};

export default function CommitteesPage() {
  const localTotalCount = LOCAL_ORGANISING_COMMITTEE.reduce(
    (sum, group) => sum + group.members.length,
    0
  );

  return (
    <div className="bg-ice-soft/50">
      <PageHeader
        kicker="Governance & Leadership"
        title="Committees"
        subtitle="Patrons, Advisory Committee, Local Organising Committee, and Technical Committee guiding GEOCON-2026 at CUSAT."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12 sm:space-y-16">
        {/* Patrons */}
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
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-navy-light text-white p-6 sm:p-8 border border-gold/40 shadow-card flex flex-col justify-center"
              >
                <div className="absolute top-0 inset-x-0 h-1 bg-gold-gradient" />
                <div className="space-y-2">
                  <span className="inline-block rounded-full bg-gold/20 text-gold-light border border-gold/40 px-3 py-0.5 text-[11px] font-heading font-extrabold uppercase tracking-widest">
                    Patron
                  </span>
                  <h3 className="text-xl sm:text-2xl font-heading font-extrabold text-white leading-snug break-words">
                    {patron.name}
                  </h3>
                  {patron.designation && (
                    <p className="text-sm sm:text-base text-slate-200 font-medium break-words">
                      {patron.designation}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Advisory Committee */}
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
            {ADVISORY_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="group relative bg-white rounded-2xl p-5 border border-ice-border border-l-4 border-l-gold shadow-soft hover:shadow-card hover:border-gold/30 transition-all duration-200 flex flex-col justify-center space-y-1"
              >
                <h3 className="font-heading font-extrabold text-navy text-sm sm:text-base leading-snug break-words">
                  {member.name}
                </h3>
                {member.designation && (
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed break-words">
                    {member.designation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Local Organising Committee — v3 Hierarchy & Members */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                Department of Marine Geology and Geophysics &middot; CUSAT
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Building2 className="w-6 h-6 text-gold shrink-0" />
                Local Organising Committee
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-navy text-gold px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider shadow-sm">
              {localTotalCount} Members
            </span>
          </div>

          <div className="space-y-7">
            {LOCAL_ORGANISING_COMMITTEE.map((subgroup) => (
              <div key={subgroup.role} className="space-y-3">
                <h3 className="text-xs sm:text-sm font-heading font-extrabold uppercase tracking-[0.22em] text-gold-dark">
                  {subgroup.role}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {subgroup.members.map((member) => (
                    <div
                      key={member.name}
                      className="bg-white rounded-2xl p-4 sm:p-5 border border-ice-border border-l-4 border-l-teal shadow-soft hover:shadow-card hover:border-ice transition-all duration-200 space-y-1"
                    >
                      <div className="font-heading font-extrabold text-navy text-sm sm:text-base leading-snug break-words">
                        {member.name}
                      </div>
                      {member.designation && (
                        <div className="text-xs font-semibold text-teal tracking-wide">
                          {member.designation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Technical Committee */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-ice flex items-center justify-center text-gold-dark shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
              Technical Committee
            </h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed text-justify">
            As stated in the GEOCON-2026 Call for Abstracts, the Technical Committee
            reviews all submitted abstracts for scientific merit and content and
            finalises the technical programme and oral/poster assignments.
          </p>
        </section>
      </div>
    </div>
  );
}
