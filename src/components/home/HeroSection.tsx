import React from "react";
import Link from "next/link";
import { ArrowRight, LogIn, Sparkles, UserPlus } from "lucide-react";
import { CONFERENCE_INFO } from "@/data/conference";
import { InstitutionalLogos } from "@/components/layout/InstitutionalLogos";

const JUBILEE_SPARKLES = [
  { top: "14%", left: "10%", delay: "0s", size: "w-1.5 h-1.5" },
  { top: "24%", right: "12%", delay: "0.7s", size: "w-2 h-2" },
  { top: "62%", left: "18%", delay: "1.3s", size: "w-1.5 h-1.5" },
  { top: "74%", right: "22%", delay: "0.4s", size: "w-2 h-2" },
  { top: "38%", left: "54%", delay: "1.1s", size: "w-1.5 h-1.5" },
  { top: "18%", left: "44%", delay: "1.8s", size: "w-1.5 h-1.5" },
];

export function HeroSection({ deadlineLabel }: { deadlineLabel: string }) {
  return (
    <section className="relative bg-navy text-white overflow-hidden">
      {/* Ocean Aerial Photography Background + Rich Deep Navy Overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 opacity-30"
        style={{ backgroundImage: "url('/images/ocean-hero.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-navy-dark/95 via-navy/88 to-teal-dark/75" />

      {/* Subtle Grand Golden Jubilee Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-gold/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-24 w-80 h-80 rounded-full bg-teal/20 blur-3xl"
      />

      {/* Celebratory Shimmer Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {JUBILEE_SPARKLES.map((s, idx) => (
          <span
            key={idx}
            style={{
              top: s.top,
              left: s.left,
              right: s.right,
              animationDelay: s.delay,
            }}
            className={`animate-twinkle absolute rounded-full bg-gold-light shadow-[0_0_10px_rgba(242,207,116,0.9)] ${s.size}`}
          />
        ))}
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-10 sm:pb-24 space-y-8 sm:space-y-12">
        {/* Top White Institutional Partners Bar */}
        <div className="max-w-5xl mx-auto animate-fade-up">
          <InstitutionalLogos />
        </div>

        {/* Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-8 space-y-5 sm:space-y-6 text-center lg:text-left animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-gold/35 px-4 py-1.5 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-gold-light shrink-0" />
              <span className="text-[11px] sm:text-xs font-heading font-bold tracking-[0.2em] uppercase text-gold-light">
                {CONFERENCE_INFO.fullName}
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-[4.25rem] xl:text-[5rem] font-heading font-extrabold tracking-tight leading-[1.06]">
              GEOCON<span className="text-gold-gradient">-2026</span>
            </h1>

            <div className="space-y-2 max-w-2xl mx-auto lg:mx-0">
              <p className="text-xl sm:text-3xl font-heading font-bold text-white leading-snug">
                {CONFERENCE_INFO.heroHeadline}
              </p>
              <p className="text-base sm:text-xl font-normal text-slate-200/95 leading-relaxed">
                {CONFERENCE_INFO.heroSubheadline}
              </p>
            </div>

            {/* Gold Gradient Call for Abstracts Pill */}
            <div className="pt-1 flex justify-center lg:justify-start">
              <Link
                href="/call-for-abstracts"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-gradient px-5 sm:px-7 py-3 text-xs sm:text-base font-heading font-bold text-navy shadow-lg transition hover:scale-[1.02]"
              >
                <span>Call for Abstracts &middot; Deadline {deadlineLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-navy px-7 py-3.5 text-sm font-heading font-bold shadow-md hover:bg-ice transition"
              >
                <UserPlus className="w-4 h-4 text-teal" />
                Register Now
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/35 bg-white/5 backdrop-blur-sm text-white px-7 py-3.5 text-sm font-heading font-bold hover:bg-white/15 transition"
              >
                <LogIn className="w-4 h-4 text-gold-light" />
                Participant Login
              </Link>
            </div>
          </div>

          {/* Celebratory Golden Jubilee "50 YEARS" Medallion */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="relative flex items-center justify-center w-52 h-52 sm:w-60 sm:h-60 animate-float-slow">
              {/* Outer Ambient Golden Halo */}
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-gold/25 blur-2xl"
              />
              {/* Rotating Dashed Celebration Ring */}
              <div
                aria-hidden="true"
                className="animate-spin-slow absolute inset-0 rounded-full border-2 border-dashed border-gold/65"
              />
              {/* Main Metallic Gold Medallion */}
              <div className="relative flex flex-col items-center justify-center w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-gold-gradient border-4 border-white shadow-[0_20px_50px_rgba(200,150,46,0.45)] ring-4 ring-gold/30">
                <div
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-white/55 pointer-events-none"
                />
                <div className="relative flex flex-col items-center justify-center text-center text-navy px-4">
                  <span className="text-5xl sm:text-6xl font-heading font-extrabold leading-none tracking-tight">
                    50
                  </span>
                  <span className="mt-1.5 text-xs sm:text-sm font-heading font-extrabold tracking-[0.34em] ml-[0.34em] uppercase">
                    Years
                  </span>
                  <span className="mt-1.5 text-[11px] sm:text-xs font-heading font-bold tracking-[0.14em] uppercase text-navy/85 border-t border-navy/20 pt-1">
                    1976 &ndash; 2026
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Jointly Organised By Frosted Glass Strip */}
        <div className="rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-sm p-5 sm:p-6 max-w-4xl mx-auto lg:mx-0 text-center lg:text-left space-y-1.5">
          <p className="text-[11px] sm:text-xs font-heading font-bold tracking-[0.24em] uppercase text-gold-light">
            Jointly Organised By
          </p>
          <p className="text-base sm:text-lg font-heading font-bold text-white">
            Department of Marine Geology and Geophysics
          </p>
          <p className="text-xs sm:text-sm text-slate-200">
            School of Marine Sciences &nbsp;|&nbsp; CUSAT-NCPOR Centre for Polar Sciences
          </p>
          <p className="text-sm sm:text-base font-heading font-bold text-white">
            Cochin University of Science and Technology (CUSAT) &amp; National Centre for Polar and Ocean Research
          </p>
          <p className="text-xs sm:text-sm text-slate-300">Kochi, Keralam &ndash; 682016</p>
        </div>
      </div>
    </section>
  );
}
