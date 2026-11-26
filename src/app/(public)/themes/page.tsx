import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Layers } from "lucide-react";
import { FOCAL_THEMES } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Focal Themes & Sub-themes",
  description:
    "Explore all 9 focal themes and sub-themes of GEOCON-2026 across solid earth, marine geology, geophysics, ocean-climate, polar, and atmospheric sciences.",
};

export default function ThemesPage() {
  return (
    <div>
      <PageHeader
        kicker="Scientific Programme · 9 Tracks"
        title="Focal Themes & Sub-themes"
        subtitle="GEOCON-2026 invites original research contributions across nine interdisciplinary tracks spanning Earth, Ocean, Polar, and Atmospheric Sciences."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {/* Quick Jump Theme Navigator */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-ice-border shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-[0.2em] text-teal">
            <Layers className="w-4 h-4" /> Jump to a Focal Theme
          </div>
          <div className="flex flex-wrap gap-2">
            {FOCAL_THEMES.map((t) => (
              <a
                key={t.number}
                href={`#theme-${t.number}`}
                className="inline-flex items-center gap-2 rounded-full bg-ice-soft hover:bg-navy hover:text-white border border-ice-border px-3.5 py-1.5 text-xs font-heading font-bold text-navy transition"
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center text-white ${
                    t.accent === "teal" ? "bg-teal" : "bg-navy"
                  }`}
                >
                  {t.number}
                </span>
                <span className="truncate max-w-[190px] sm:max-w-xs">{t.title}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Redesigned 2-Column Editorial Theme Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-7">
          {FOCAL_THEMES.map((theme) => {
            const isTeal = theme.accent === "teal";
            const isLastOdd = theme.number === 9;
            return (
              <article
                key={theme.number}
                id={`theme-${theme.number}`}
                className={`scroll-mt-24 group relative bg-white rounded-3xl border border-ice-border shadow-soft hover:shadow-card transition-all duration-300 overflow-hidden flex flex-col ${
                  isLastOdd ? "lg:col-span-2" : ""
                }`}
              >
                {/* Top Metallic Accent Bar */}
                <div
                  className={`h-1.5 w-full ${
                    isTeal ? "bg-gradient-to-r from-teal to-teal-light" : "bg-gradient-to-r from-navy to-navy-light"
                  }`}
                />

                <div className="p-6 sm:p-8 flex-1 flex flex-col gap-5">
                  <div className="flex items-start gap-4 sm:gap-5">
                    <div
                      className={`w-14 h-14 rounded-2xl shrink-0 flex flex-col items-center justify-center text-white shadow-md ring-4 ${
                        isTeal
                          ? "bg-teal ring-teal/15"
                          : "bg-navy ring-navy/10"
                      }`}
                    >
                      <span className="text-[9px] font-heading uppercase tracking-widest opacity-80 leading-none">
                        Track
                      </span>
                      <span className="text-xl font-heading font-extrabold leading-tight">
                        0{theme.number}
                      </span>
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <span className="text-[11px] font-heading font-bold uppercase tracking-[0.2em] text-gold-dark">
                        Focal Theme {theme.number}
                      </span>
                      <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy leading-snug group-hover:text-teal transition">
                        {theme.title}
                      </h2>
                    </div>
                  </div>

                  <div className="h-px bg-ice-border" />

                  <ul
                    className={`grid grid-cols-1 gap-3 text-slate-700 text-sm sm:text-[15px] leading-relaxed ${
                      isLastOdd ? "md:grid-cols-2" : ""
                    }`}
                  >
                    {theme.subThemes.map((sub) => (
                      <li
                        key={sub}
                        className="flex items-start gap-2.5 bg-ice-soft/75 rounded-2xl px-4 py-3 border border-ice-border/60"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isTeal ? "text-teal" : "text-navy"
                          }`}
                        />
                        <span>{sub}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Submission Callout */}
        <div className="relative overflow-hidden bg-navy text-white rounded-3xl p-7 sm:p-10 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 relative z-10">
            <div className="inline-flex items-center gap-2 text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold-light">
              <Compass className="w-4 h-4" />
              Ready to Contribute?
            </div>
            <h3 className="text-2xl sm:text-3xl font-heading font-extrabold">
              Submit Your Abstract Online
            </h3>
            <p className="text-sm text-slate-300 max-w-xl">
              Prepare an abstract of about 300 words under any of the 9 focal themes and submit
              directly through your participant dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0 relative z-10 w-full md:w-auto">
            <Link
              href="/call-for-abstracts"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-gold-gradient text-navy px-6 py-3.5 font-heading font-bold text-sm transition"
            >
              Submission Guidelines <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-full border border-white/30 text-white px-6 py-3.5 font-heading font-bold text-sm hover:bg-white/10 transition"
            >
              Register Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
