import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Sparkles, Award } from "lucide-react";
import { GOLDEN_JUBILEE_COPY } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Golden Jubilee",
  description:
    "50 Years of Marine Geology at CUSAT (1976–2026) — celebrating five decades of academic excellence, research accomplishments, curtain raiser ceremony, and commemoration moments.",
};

const COLLAGE_HIGHLIGHTS = [
  {
    id: "keynote-memories",
    src: "/images/golden_jubilee/photo-keynote-addresses.jpg",
    alt: "Founding mentors and distinguished guests sharing reminiscences at the Golden Jubilee Inaugural Ceremony, Department of Marine Geology & Geophysics, CUSAT",
    category: "MEMORIES & MILESTONES",
    title: "Founding Mentors & Distinguished Guests Sharing Reminiscences of Five Decades",
    description:
      "Senior faculty, founding leaders, and distinguished mentors sharing historical insights and reflections from 50 years of marine geoscience excellence.",
  },
  {
    id: "felicitation-alumni",
    src: "/images/golden_jubilee/photo-felicitation-audience.jpg",
    alt: "Felicitation of founding pioneers alongside alumni, research scholars, and students at the Golden Jubilee celebrations",
    category: "FELICITATION & ALUMNI",
    title: "Felicitation of Founding Pioneers alongside Alumni, Research Scholars, and Students",
    description:
      "Honouring departmental stalwarts and celebrating with multi-generational alumni serving across premier national research organizations and academia.",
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12 sm:space-y-16">
        {/* Hero Golden Jubilee Story */}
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

        {/* Curtain Raiser Ceremony */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-ice-border shadow-soft space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                School of Marine Sciences Auditorium · CUSAT Lakeside Campus
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Camera className="w-6 h-6 text-gold-dark shrink-0" />
                Curtain Raiser Ceremony
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-navy text-gold px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider shadow-sm">
              MG @ 50 Moments
            </span>
          </div>

          <figure className="overflow-hidden rounded-2xl sm:rounded-3xl border border-ice-border shadow-card bg-navy-dark">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              <Image
                src="/images/curtain-raiser.jpg"
                alt="Inauguration of the Curtain Raiser Ceremony of the Golden Jubilee Celebrations by Prof. (Dr.) K. T. Damodaran"
                fill
                priority
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover object-center"
              />
            </div>
            <figcaption className="p-5 sm:p-6 bg-white border-t border-ice-border">
              <p className="text-sm sm:text-base font-heading font-semibold text-navy leading-relaxed text-justify">
                Inauguration of the Curtain Raiser Ceremony of the Golden Jubilee Celebrations by Prof. (Dr.) K. T. Damodaran, the founding Head of the Department of Marine Geology and Geophysics and former Director of the School of Marine Sciences, CUSAT
              </p>
            </figcaption>
          </figure>
        </section>

        {/* Commemoration Photo Collages */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                MG @ 50 Commemoration Gallery
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Sparkles className="w-6 h-6 text-gold-dark shrink-0" />
                Celebration Highlights &amp; Memories
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-white border border-ice-border text-navy px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider shadow-sm">
              Photo Collages
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
            {COLLAGE_HIGHLIGHTS.map((collage) => (
              <figure
                key={collage.id}
                className="bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden flex flex-col group transition hover:shadow-xl"
              >
                <div className="relative aspect-[16/8.2] w-full overflow-hidden bg-slate-100">
                  <Image
                    src={collage.src}
                    alt={collage.alt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-center group-hover:scale-[1.01] transition duration-500"
                  />
                </div>
                <figcaption className="p-5 sm:p-6 bg-white border-t border-ice-border flex flex-col justify-between flex-1 gap-2.5">
                  <div className="space-y-2">
                    <div>
                      <span className="inline-block rounded-full bg-navy text-gold-light border border-gold/30 text-[11px] font-heading font-extrabold px-3 py-1 uppercase tracking-wider">
                        {collage.category}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-heading font-bold text-navy leading-snug">
                      {collage.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed text-justify">
                    {collage.description}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Golden Jubilee Milestones Pill Strip */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-4">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-gold-dark shrink-0" />
            <h3 className="text-base sm:text-lg font-heading font-extrabold text-navy">
              50-Year Heritage of Marine Geosciences (1976 – 2026)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xl font-heading font-extrabold text-teal">1976</span>
              <p className="text-xs text-slate-700 font-medium">Master&apos;s Programme in Marine Geology established under School of Marine Sciences</p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xl font-heading font-extrabold text-teal">1992</span>
              <p className="text-xs text-slate-700 font-medium">Master&apos;s Programme in Marine Geophysics introduced</p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-1">
              <span className="text-xl font-heading font-extrabold text-teal">1996</span>
              <p className="text-xs text-slate-700 font-medium">Attained full Departmental Status at CUSAT</p>
            </div>
            <div className="rounded-2xl bg-navy text-white p-4 space-y-1 border border-gold/40 shadow-sm">
              <span className="text-xl font-heading font-extrabold text-gold">2026</span>
              <p className="text-xs text-slate-200 font-medium">Golden Jubilee of M.Sc. Marine Geology &amp; GEOCON-2026</p>
            </div>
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
