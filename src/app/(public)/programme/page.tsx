import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, FileText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "Programme & Schedule",
  description: "The detailed scientific programme and schedule for GEOCON-2026 will be shared shortly.",
};

export default function ProgrammePage() {
  return (
    <div>
      <PageHeader
        kicker="Scientific Schedule"
        title="Programme & Schedule"
        subtitle="Detailed session timings, speaker line-up, and technical presentation slots for GEOCON-2026."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        {/* Main Announcement Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-ice-border shadow-card text-center space-y-6">
          <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-ice flex items-center justify-center text-teal shadow-soft">
            <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-teal" />
          </div>

          <div className="space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 text-gold-dark border border-gold/40 px-3.5 py-1 text-xs font-heading font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Coming Soon
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-extrabold text-navy leading-tight">
              Programme Schedule Will Be Shared Shortly
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed text-justify sm:text-center">
              The detailed day-wise scientific programme, keynote sessions, plenary lectures, and oral &amp; poster presentation schedules are currently being structured by the Technical Committee following abstract submissions.
            </p>
          </div>

          <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 sm:p-6 max-w-xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gold shrink-0" />
              <div>
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-teal">
                  Conference Dates
                </p>
                <p className="text-sm sm:text-base font-heading font-extrabold text-navy">
                  {SITE_CONFIG.defaultImportantDates.conferenceDates}
                </p>
              </div>
            </div>
            <Link
              href="/important-dates"
              className="text-xs font-heading font-bold text-teal hover:text-navy transition flex items-center gap-1"
            >
              Dates &amp; Venue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/call-for-abstracts"
              className="btn-touch w-full sm:w-auto rounded-full bg-gold-gradient text-navy px-6 py-3 font-heading font-bold text-sm shadow-md transition"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Call for Abstracts</span>
            </Link>
            <Link
              href="/themes"
              className="btn-touch w-full sm:w-auto rounded-full border border-navy/20 text-navy px-6 py-3 font-heading font-bold text-sm hover:bg-ice transition"
            >
              <span>Explore 9 Focal Themes</span>
            </Link>
          </div>
        </div>

        {/* What to Expect Overview */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-4">
          <h3 className="text-base sm:text-lg font-heading font-extrabold text-navy">
            Scientific Programme Highlights
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-teal">Track 01</span>
              <p className="text-xs sm:text-sm font-heading font-bold text-navy">Inaugural &amp; Keynote Addresses</p>
              <p className="text-[11px] text-slate-600">Golden Jubilee celebrations and inaugural lectures by distinguished scientists.</p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-teal">Track 02</span>
              <p className="text-xs sm:text-sm font-heading font-bold text-navy">Plenary &amp; Invited Talks</p>
              <p className="text-[11px] text-slate-600">Perspectives across earth, ocean, atmospheric, and polar sciences.</p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-teal">Track 03</span>
              <p className="text-xs sm:text-sm font-heading font-bold text-navy">Oral &amp; Poster Sessions</p>
              <p className="text-[11px] text-slate-600">Parallel technical presentations spanning all 9 focal research themes.</p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-teal">Track 04</span>
              <p className="text-xs sm:text-sm font-heading font-bold text-navy">Awards &amp; Valedictory</p>
              <p className="text-[11px] text-slate-600">Best Oral and Poster presentation awards and conference recommendations.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
