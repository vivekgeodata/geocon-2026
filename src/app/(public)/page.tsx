import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Compass, FileText, GraduationCap, MapPin } from "lucide-react";
import { ABOUT_COPY, CATEGORY_LABELS, FOCAL_THEMES, GOLDEN_JUBILEE_COPY } from "@/data/conference";
import { SITE_CONFIG } from "@/config/site";
import { getSiteSettings } from "@/lib/settings";
import { HeroSection } from "@/components/home/HeroSection";
import { CountdownTimer } from "@/components/home/CountdownTimer";
import { NoBreakUniversity } from "@/components/ui/NoBreakUniversity";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const { importantDates, fees, deadline } = settings;

  return (
    <div>
      <HeroSection deadlineLabel={importantDates.abstractDeadlineLabel} />

      {/* Live Countdown */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <CountdownTimer
          deadlineIso={deadline}
          deadlineLabel={importantDates.abstractDeadlineLabel}
        />
      </section>

      {/* Golden Jubilee Introduction + Milestones */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 sm:space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
              Golden Jubilee Milestone · 1976 – 2026
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-extrabold text-navy leading-tight">
              {GOLDEN_JUBILEE_COPY.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed text-justify">{GOLDEN_JUBILEE_COPY.story}</p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
              <Link
                href="/golden-jubilee"
                className="btn-touch w-full sm:w-auto rounded-full bg-navy text-white px-5 py-2.5 text-sm hover:bg-navy-light"
              >
                <span className="sm:hidden">Our Golden Jubilee Journey</span>
                <span className="hidden sm:inline">Marine Geology and our Golden Jubilee journey</span>
                <ArrowRight className="w-4 h-4 text-gold shrink-0" />
              </Link>
              <Link
                href="/about"
                className="btn-touch w-full sm:w-auto rounded-full border border-navy/20 text-navy px-5 py-2.5 text-sm hover:bg-ice"
              >
                About CUSAT &amp; Department
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl overflow-hidden shadow-card border border-ice-border">
              <img
                src="/images/marine-sciences-campus.jpeg"
                alt="School of Marine Sciences lakeside campus at CUSAT, Kochi"
                className="w-full h-48 sm:h-56 object-cover"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3">
              {ABOUT_COPY.department.milestones.map((m) => (
                <div
                  key={m.year}
                  className={`rounded-2xl p-2.5 sm:p-4 ${
                    m.featured
                      ? "bg-navy text-white shadow-lg"
                      : "bg-ice text-navy border border-ice-border"
                  }`}
                >
                  <div
                    className={`text-lg sm:text-2xl font-heading font-extrabold ${
                      m.featured ? "text-gold" : "text-teal"
                    }`}
                  >
                    {m.year}
                  </div>
                  <p
                    className={`text-[11px] sm:text-xs mt-1 leading-snug ${
                      m.featured ? "text-slate-200" : "text-slate-600"
                    }`}
                  >
                    {m.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Highlights of the 9 Focal Themes */}
      <section className="bg-ice-soft border-y border-ice-border py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
            <div>
              <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
                Scientific Scope
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-extrabold text-navy mt-1">
                9 Focal Themes
              </h2>
            </div>
            <Link
              href="/themes"
              className="inline-flex items-center gap-2 text-sm font-heading font-bold text-teal hover:text-navy transition"
            >
              View All 9 Themes &amp; 36 Sub-themes <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FOCAL_THEMES.map((theme) => (
              <Link
                key={theme.number}
                href={`/themes#theme-${theme.number}`}
                className="group bg-white hover:bg-ice-soft rounded-3xl p-6 border border-ice-border shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <span
                    className={`shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center font-heading font-extrabold text-white text-base shadow-sm ${
                      theme.accent === "teal" ? "bg-teal" : "bg-navy"
                    }`}
                  >
                    0{theme.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading font-bold text-navy text-base group-hover:text-teal transition leading-snug">
                      {theme.title}
                    </h3>
                    <ul className="mt-2.5 space-y-1 text-xs text-slate-600">
                      {theme.subThemes.slice(0, 2).map((sub) => (
                        <li key={sub} className="line-clamp-1">
                          &bull; {sub}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="text-xs font-heading font-bold text-teal flex items-center gap-1 pt-1 border-t border-ice-border/60">
                  Explore 4 sub-themes <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Key Dates & Registration Fees Snapshot */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* Key Dates */}
          <div className="bg-navy text-white rounded-3xl p-5 sm:p-8 shadow-card space-y-5 sm:space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gold/20 border border-gold/40 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-gold" />
              </div>
              <div>
                <p className="text-xs font-heading font-bold tracking-[0.2em] uppercase text-gold">
                  Schedule &amp; Venue
                </p>
                <h2 className="text-2xl font-heading font-extrabold">Important Dates</h2>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 border-b border-white/10 pb-3">
                <span className="text-slate-300">Last Date for Abstract Submission</span>
                <span className="font-heading font-bold text-gold">
                  {importantDates.abstractDeadlineLabel}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 border-b border-white/10 pb-3">
                <span className="text-slate-300">Acceptance of Abstract</span>
                <span className="font-semibold text-white">
                  {importantDates.acceptanceNotification}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 border-b border-white/10 pb-3">
                <span className="text-slate-300">Last Date for Registration</span>
                <span className="font-semibold text-white">
                  {importantDates.registrationDeadline}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 pb-1">
                <span className="text-slate-300">Conference Dates</span>
                <span className="font-semibold text-white">
                  {importantDates.conferenceDates}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gold shrink-0 mt-0.5" />
              <div className="text-xs text-slate-200 leading-relaxed">
                <div className="font-heading font-bold text-white text-sm">
                  {importantDates.venueName}
                </div>
                <div className="mt-0.5">
                  <NoBreakUniversity text={importantDates.venueAddress} />
                </div>
              </div>
            </div>

            <Link
              href="/important-dates"
              className="inline-flex items-center gap-2 text-sm font-heading font-bold text-gold hover:text-gold-light transition"
            >
              Full Dates &amp; Venue Details <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Registration Fees */}
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-ice-border shadow-card space-y-5 sm:space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-ice flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-teal" />
              </div>
              <div>
                <p className="text-xs font-heading font-bold tracking-[0.2em] uppercase text-teal">
                  Participation
                </p>
                <h2 className="text-2xl font-heading font-extrabold text-navy">
                  Registration Fees
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { key: "FACULTY_SCIENTIST", amount: fees.FACULTY_SCIENTIST },
                { key: "POST_DOC", amount: fees.POST_DOC },
                { key: "RESEARCH_SCHOLAR", amount: fees.RESEARCH_SCHOLAR },
                { key: "STUDENT", amount: fees.STUDENT },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between bg-ice rounded-2xl px-5 py-3.5"
                >
                  <span className="font-semibold text-navy text-sm sm:text-base">
                    {CATEGORY_LABELS[item.key]}
                  </span>
                  <span className="font-heading font-extrabold text-teal text-base sm:text-lg">
                    INR {item.amount}/-
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm font-semibold text-teal">
              {SITE_CONFIG.feesSameNote}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/register?type=abstract"
                className="btn-touch w-full sm:w-auto rounded-full bg-gold text-navy px-5 sm:px-6 py-3 text-sm hover:bg-gold-light"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">Register &amp; Submit Abstract</span>
                <span className="hidden sm:inline">Submit Abstract &amp; Register</span>
              </Link>
              <Link
                href="/register?type=delegate"
                className="btn-touch w-full sm:w-auto rounded-full bg-navy text-white px-5 py-3 text-sm hover:bg-navy-light"
              >
                Register Without Abstract
              </Link>
              <Link
                href="/registration"
                className="btn-touch w-full sm:w-auto rounded-full border border-navy/20 text-navy px-5 py-3 text-sm font-semibold hover:bg-ice"
              >
                <Compass className="w-4 h-4 text-teal shrink-0" />
                Registration Guide
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
