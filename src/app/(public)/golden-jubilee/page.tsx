import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Sparkles } from "lucide-react";
import { GOLDEN_JUBILEE_COPY } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Golden Jubilee",
  description:
    "50 Years of Marine Geology at CUSAT (1976–2026) — celebrating five decades of academic excellence, research accomplishments, and Golden Jubilee curtain raiser moments.",
};

const GOLDEN_JUBILEE_GALLERY = [
  {
    src: "/images/golden_jubilee/Photo_2.jpg.jpeg",
    alt: "Dignitaries addressing the MG @ 50 Golden Jubilee Inaugural and Curtain Raiser Ceremony at CUSAT",
    caption: "Inaugural & Keynote Addresses — MG @ 50 Curtain Raiser Ceremony",
  },
  {
    src: "/images/golden_jubilee/Photo_3.jpg.jpeg",
    alt: "Felicitation of founding faculty and gathering of alumni, faculty, and students at the Golden Jubilee Ceremony",
    caption: "Felicitation of Founding Faculty & Gathering of Alumni, Scholars, and Guests",
  },
];

export default function GoldenJubileePage() {
  return (
    <div className="bg-ice-soft/50">
      <PageHeader
        kicker={`Golden Jubilee · ${GOLDEN_JUBILEE_COPY.span}`}
        title="50 Years of Marine Geology at CUSAT"
        subtitle="Celebrating five decades of academic excellence, pioneering marine geoscience research, and contributions to society."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10 sm:space-y-14">
        {/* Featured Curtain Raiser Photo */}
        <figure className="rounded-3xl overflow-hidden border border-ice-border shadow-card bg-white">
          <Image
            src={GOLDEN_JUBILEE_COPY.bannerSrc}
            alt={GOLDEN_JUBILEE_COPY.bannerAlt}
            width={1280}
            height={720}
            quality={85}
            priority
            sizes="(max-width: 768px) 100vw, 1280px"
            className="w-full h-auto max-h-[540px] object-cover object-center"
          />
        </figure>

        {/* Golden Jubilee Story */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-ice-border shadow-soft space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            <Sparkles className="w-4 h-4 text-gold-dark shrink-0" />
            Golden Jubilee Milestone · {GOLDEN_JUBILEE_COPY.span}
          </div>
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
            {GOLDEN_JUBILEE_COPY.heading}
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed text-justify">
            {GOLDEN_JUBILEE_COPY.story}
          </p>
        </section>

        {/* Golden Jubilee Photo Gallery */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                30 January 2026 · School of Marine Sciences, CUSAT
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Camera className="w-6 h-6 text-gold-dark shrink-0" />
                Curtain Raiser Ceremony Gallery
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            {GOLDEN_JUBILEE_GALLERY.map((photo) => (
              <figure
                key={photo.src}
                className="rounded-3xl overflow-hidden border border-ice-border shadow-card bg-white flex flex-col"
              >
                <div className="bg-ice-soft/60">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    width={1600}
                    height={800}
                    quality={85}
                    sizes="(max-width: 1024px) 100vw, 600px"
                    className="w-full h-auto object-contain"
                  />
                </div>
                <figcaption className="px-5 py-3.5 border-t border-ice-border text-xs sm:text-sm font-heading font-semibold text-navy">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Bottom Callout */}
        <section className="bg-navy text-white rounded-3xl p-7 sm:p-10 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold-light">
              Join the Golden Jubilee Conference
            </p>
            <h3 className="text-2xl sm:text-3xl font-heading font-extrabold">
              Be Part of GEOCON-2026 at CUSAT
            </h3>
            <p className="text-sm text-slate-300 text-justify">
              Explore our nine interdisciplinary focal themes and submit your abstract online to
              join researchers, academicians, and industry leaders in Kochi.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0 w-full md:w-auto">
            <Link
              href="/themes"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-gold-gradient text-navy px-6 py-3.5 font-heading font-bold text-sm transition"
            >
              Explore the 9 Focal Themes <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 rounded-full border border-white/30 text-white px-6 py-3.5 font-heading font-bold text-sm hover:bg-white/10 transition"
            >
              Register for GEOCON-2026
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
