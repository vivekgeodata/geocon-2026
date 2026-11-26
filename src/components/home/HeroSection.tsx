import React from "react";
import Link from "next/link";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { CONFERENCE_INFO } from "@/data/conference";
import { InstitutionalLogos } from "@/components/layout/InstitutionalLogos";

export function HeroSection({ deadlineLabel }: { deadlineLabel: string }) {
  return (
    <section className="relative bg-navy text-white overflow-hidden">
      {/* Ocean Aerial Photography Background + Deep Navy Overlay matching Brochure Cover */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 opacity-35"
        style={{ backgroundImage: "url('/images/ocean-hero.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-navy-dark/95 via-navy/85 to-teal-dark/70" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-10 sm:pb-20 space-y-10">
        {/* Top White Rounded Institutional Logos Slot Bar */}
        <div className="max-w-3xl mx-auto animate-fade-up">
          <InstitutionalLogos />
        </div>

        {/* Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-9 space-y-6 animate-fade-up">
            <p className="text-xs sm:text-sm font-heading font-bold tracking-[0.26em] uppercase text-gold">
              {CONFERENCE_INFO.fullName}
            </p>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-heading font-extrabold tracking-tight leading-none">
              GEOCON<span className="text-gold-gradient">-2026</span>
            </h1>

            <div className="space-y-2 max-w-2xl">
              <p className="text-2xl sm:text-3xl font-heading font-bold text-white leading-snug">
                {CONFERENCE_INFO.heroHeadline}
              </p>
              <p className="text-lg sm:text-xl font-normal text-slate-200">
                {CONFERENCE_INFO.heroSubheadline}
              </p>
            </div>

            {/* Gold Pill Call for Abstracts */}
            <div className="pt-1">
              <Link
                href="/call-for-abstracts"
                className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-6 py-3 text-sm sm:text-base font-heading font-bold text-navy shadow-lg transition"
              >
                <span>Call for Abstracts &middot; Deadline {deadlineLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-white text-navy px-6 py-3 text-sm font-heading font-bold shadow-md hover:bg-ice transition"
              >
                <UserPlus className="w-4 h-4 text-teal" />
                Register Now
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border-2 border-white/40 text-white px-6 py-3 text-sm font-heading font-bold hover:bg-white/10 transition"
              >
                <LogIn className="w-4 h-4 text-gold" />
                Participant Login
              </Link>
            </div>
          </div>

          {/* Circular Gold "50 YEARS" Badge matching Brochure Cover */}
          <div className="lg:col-span-3 flex justify-start lg:justify-end">
            <div className="relative flex items-center justify-center w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gold-gradient border-4 border-white shadow-2xl ring-4 ring-gold/30">
              <div className="absolute inset-2 rounded-full border border-white/45 pointer-events-none" />
              <div className="text-center text-navy relative">
                <div className="text-5xl sm:text-6xl font-heading font-extrabold leading-none">
                  50
                </div>
                <div className="mt-1 text-xs sm:text-sm font-heading font-extrabold tracking-[0.28em] uppercase">
                  Years
                </div>
                <div className="mt-1 text-[10px] font-heading font-bold tracking-wider uppercase text-navy/80">
                  1976 – 2026
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Jointly Organised By Footer Strip */}
        <div className="border-t border-white/15 pt-6 space-y-1.5 max-w-3xl">
          <p className="text-xs font-heading font-bold tracking-[0.24em] uppercase text-gold">
            Jointly Organised By
          </p>
          <p className="text-base sm:text-lg font-heading font-bold text-white">
            Department of Marine Geology and Geophysics
          </p>
          <p className="text-sm text-slate-200">
            School of Marine Sciences &nbsp;|&nbsp; CUSAT-NCPOR Centre for Polar Sciences
          </p>
          <p className="text-sm sm:text-base font-heading font-bold text-white">
            Cochin University of Science and Technology (CUSAT) &amp; National Centre for Polar and Ocean Research
          </p>
          <p className="text-xs sm:text-sm text-slate-300">Kochi, Keralam – 682016</p>
        </div>
      </div>
    </section>
  );
}
