import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, LogIn, MapPin, UserPlus } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { CONFERENCE_INFO } from "@/data/conference";
import { GoldenJubileeBadge } from "@/components/home/GoldenJubileeBadge";
import { HeroEventsShowcase } from "@/components/home/HeroEventsShowcase";
import { SpeakerPostersCarousel } from "@/components/home/SpeakerPostersCarousel";
import { BrandLogo } from "@/components/ui/BrandLogo";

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

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-10 sm:pb-20 lg:pb-24 space-y-6 sm:space-y-12">
        {/* Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start animate-fade-up">
            <div className="w-full max-w-[320px] sm:max-w-[440px] lg:max-w-[520px] space-y-4 sm:space-y-5 text-center lg:text-left">
              {/* GEOCON Logo */}
              <h1 className="flex justify-center lg:justify-start w-full">
                <span className="sr-only">
                  {SITE_CONFIG.brandLeft}{SITE_CONFIG.brandRight}
                </span>
                <BrandLogo
                  variant="geocon-white"
                  size="lg"
                  onDark
                  priority
                  displayWidth={320}
                  displayHeight={59}
                  className="sm:hidden w-full h-auto"
                />
                <BrandLogo
                  variant="geocon-white"
                  size="lg"
                  onDark
                  priority
                  displayWidth={440}
                  displayHeight={81}
                  className="hidden sm:inline-flex lg:hidden w-full h-auto"
                />
                <BrandLogo
                  variant="geocon-white"
                  size="lg"
                  onDark
                  priority
                  displayWidth={520}
                  displayHeight={96}
                  className="hidden lg:inline-flex w-full h-auto"
                />
              </h1>

              {/* (a) & (b) Headline and Subheadline aligned within logo width */}
              <div className="space-y-1 w-full text-center lg:text-left">
                <p className="text-[16px] sm:text-[22px] lg:text-[26px] font-heading font-bold text-white leading-tight tracking-tight whitespace-nowrap">
                  {CONFERENCE_INFO.heroHeadline}
                </p>
                <p className="text-[13.5px] sm:text-[18.5px] lg:text-[22px] font-normal text-slate-200/95 leading-tight tracking-tight whitespace-nowrap">
                  {CONFERENCE_INFO.heroSubheadline}
                </p>
              </div>

              {/* (c) Conference Dates & Venue Meta Bar aligned to both edges */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 w-full pt-2 sm:pt-2.5">
                <div className="sm:col-span-5 inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.08] border border-white/15 px-3 py-2 backdrop-blur-sm shadow-sm">
                  <Calendar className="w-4 h-4 text-gold-light shrink-0" />
                  <span className="text-xs sm:text-[13px] font-semibold text-white whitespace-nowrap">
                    {SITE_CONFIG.defaultImportantDates.conferenceDates}
                  </span>
                </div>
                <div className="sm:col-span-7 inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.08] border border-white/15 px-3 py-2 backdrop-blur-sm shadow-sm">
                  <MapPin className="w-4 h-4 text-teal-light shrink-0" />
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-200 whitespace-nowrap">
                    Lakeside Campus CUSAT, Kochi, Kerala
                  </span>
                </div>
              </div>

              {/* (d) Gold Gradient Call for Abstracts Pill spanning full logo width */}
              <div className="w-full pt-0.5">
                <Link
                  href="/call-for-abstracts"
                  className="btn-touch w-full rounded-full bg-gold-gradient px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-base text-navy shadow-lg hover:scale-[1.01] justify-center"
                >
                  <span className="sm:hidden">Abstracts &middot; Due {deadlineLabel}</span>
                  <span className="hidden sm:inline">Call for Abstracts | Deadline {deadlineLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>

              {/* (e) Action Buttons spanning full logo width evenly */}
              <div className="grid grid-cols-2 gap-3 w-full pt-0.5">
                <Link
                  href="/register"
                  className="btn-touch w-full rounded-full bg-white text-navy px-3 sm:px-6 py-3 text-xs sm:text-sm shadow-md hover:bg-ice justify-center"
                >
                  <UserPlus className="w-4 h-4 text-teal shrink-0" />
                  <span>Register<span className="hidden sm:inline"> Now</span></span>
                </Link>
                <Link
                  href="/login"
                  className="btn-touch w-full rounded-full border-2 border-white/35 bg-white/5 backdrop-blur-sm text-white px-3 sm:px-6 py-3 text-xs sm:text-sm hover:bg-white/15 justify-center"
                >
                  <LogIn className="w-4 h-4 text-gold-light shrink-0" />
                  <span><span className="hidden sm:inline">Participant </span>Login</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Celebratory Golden Jubilee "50 YEARS" Medallion */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <GoldenJubileeBadge />
          </div>
        </div>

        {/* Jointly Organised By Frosted Glass Strip */}
        <div className="w-full rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-sm p-4 sm:p-6 text-center lg:text-left space-y-1.5">
          <p className="text-[11px] sm:text-xs font-heading font-bold tracking-[0.24em] uppercase text-gold-light">
            {SITE_CONFIG.organiserLines.label}
          </p>
          <p className="text-xs sm:text-sm font-heading font-bold text-white leading-snug">
            {SITE_CONFIG.organiserLines.department}
          </p>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed flex flex-wrap items-center justify-center lg:justify-start gap-x-2 gap-y-0.5">
            {SITE_CONFIG.organiserLines.subUnits.map((unit, idx) => (
              <React.Fragment key={unit}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-gold/70 font-bold">
                    |
                  </span>
                )}
                <span>{unit}</span>
              </React.Fragment>
            ))}
          </p>
          <p className="text-xs sm:text-sm font-heading font-bold text-white leading-snug pt-0.5">
            {SITE_CONFIG.organiserLines.university}
          </p>
          <div className="space-y-0.5 pt-0.5">
            {SITE_CONFIG.organiserLines.nationalCentres.map((centre) => (
              <p
                key={centre}
                className="text-xs sm:text-sm font-semibold text-gold-light leading-snug"
              >
                {centre}
              </p>
            ))}
          </div>
        </div>

        {/* Display-Only Conference Event Highlights */}
        <HeroEventsShowcase />

        {/* Plenary, Panel & Invited Speaker Posters */}
        <SpeakerPostersCarousel embeddedInHero />
      </div>
    </section>
  );
}
