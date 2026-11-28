import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GOLDEN_JUBILEE_COPY } from "@/data/conference";
import { BrandLogo } from "@/components/ui/BrandLogo";

export const metadata: Metadata = {
  title: "Golden Jubilee",
  description:
    "50 Years of Marine Geology at CUSAT (1976–2026), Patrons, and the GEOCON-2026 Advisory Committee.",
};

export default function GoldenJubileePage() {
  return (
    <div className="bg-navy text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 sm:gap-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-10">
            <div className="text-7xl sm:text-9xl font-heading font-extrabold text-gold-gradient leading-none">
              50
            </div>
            <div className="space-y-2">
              <h1 className="text-xl sm:text-3xl font-heading font-extrabold tracking-wide uppercase text-white leading-tight max-w-md">
                {GOLDEN_JUBILEE_COPY.yearsText}
              </h1>
              <p className="text-base sm:text-lg font-heading font-semibold text-slate-300 tracking-widest">
                {GOLDEN_JUBILEE_COPY.span}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-end shrink-0">
            <div className="rounded-full bg-white/5 p-2 border border-gold/35 shadow-2xl">
              <BrandLogo variant="dept" size="md" surface="dark" shine subtleGlow className="sm:hidden" displayWidth={96} displayHeight={96} />
              <BrandLogo variant="dept" size="lg" surface="dark" shine subtleGlow className="hidden sm:inline-flex" displayWidth={132} displayHeight={132} />
            </div>
          </div>
        </div>

        {/* Golden Jubilee Curtain Raiser Photo */}
        <figure className="rounded-3xl overflow-hidden border border-gold/40 shadow-card bg-navy-dark/60">
          <Image
            src={GOLDEN_JUBILEE_COPY.bannerSrc}
            alt={GOLDEN_JUBILEE_COPY.bannerAlt}
            width={1280}
            height={720}
            quality={82}
            sizes="(max-width: 768px) 100vw, 1152px"
            className="w-full h-auto max-h-[540px] object-cover object-center"
          />
        </figure>

        <div className="space-y-5 max-w-4xl">
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-white">
            {GOLDEN_JUBILEE_COPY.heading}
          </h2>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
            {GOLDEN_JUBILEE_COPY.story}
          </p>
        </div>

        {/* Patrons & Advisory Committee */}
        <div className="bg-white text-navy rounded-3xl p-8 sm:p-10 shadow-2xl space-y-8">
          <div className="space-y-5">
            <p className="text-xs sm:text-sm font-heading font-extrabold tracking-[0.28em] uppercase text-teal">
              Patrons
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {GOLDEN_JUBILEE_COPY.patrons.map((patron) => (
                <div key={patron.name} className="flex items-start gap-4">
                  <span className="mt-1.5 w-5 h-5 rounded-full bg-gold shrink-0" />
                  <div>
                    <h3 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
                      {patron.name}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 mt-0.5">
                      {patron.designation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-ice-border" />

          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-heading font-extrabold tracking-[0.28em] uppercase text-teal">
                Advisory Committee ({GOLDEN_JUBILEE_COPY.advisoryCommittee.length} Members)
              </p>
              <Link
                href="/committees"
                className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-teal hover:text-navy transition"
              >
                View Full Committee <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {GOLDEN_JUBILEE_COPY.advisoryCommittee.slice(0, 6).map((member) => (
                <div key={member.name} className="flex items-start gap-3">
                  <span className="mt-1.5 w-3.5 h-3.5 rounded-full bg-teal shrink-0" />
                  <div>
                    <h3 className="text-sm sm:text-base font-heading font-extrabold text-navy">
                      {member.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      {member.designation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <Link
            href="/themes"
            className="inline-flex items-center gap-2 rounded-full bg-gold-gradient text-navy px-6 py-3 font-heading font-bold text-sm transition"
          >
            Explore the 9 Focal Themes <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 text-white px-6 py-3 font-heading font-bold text-sm hover:bg-white/10 transition"
          >
            Register for GEOCON-2026
          </Link>
        </div>
      </div>
    </div>
  );
}
