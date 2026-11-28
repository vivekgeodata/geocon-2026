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
    "50 Years of Marine Geology at CUSAT (1976–2026) — celebrating five decades of academic excellence, research accomplishments, and Golden Jubilee curtain raiser moments.",
};

const GOLDEN_JUBILEE_PHOTOS = [
  {
    id: "featured-inaugural",
    src: "/images/golden_jubilee/ceremony-inaugural.jpg",
    alt: "Inaugural address at the MG @ 50 Golden Jubilee Ceremony, Department of Marine Geology & Geophysics, CUSAT",
    caption: "Inaugural Address by Prof. (Dr.) Sunil P.S. (Convenor) & Esteemed Faculty Dignitaries on the Dais",
    category: "Inaugural Session",
  },
  {
    id: "stage-curtain-raiser",
    src: "/images/golden_jubilee/curtain-raiser-stage.jpg",
    alt: "Keynote lecture and curtain raiser address at the School of Marine Sciences auditorium",
    caption: "Curtain Raiser Address & Launch of the Year-Long Golden Jubilee Celebrations",
    category: "Keynote Address",
  },
  {
    id: "moments-keynote",
    src: "/images/golden_jubilee/photo-keynote-addresses.jpg",
    alt: "Dignitaries and founding mentors addressing the audience at MG @ 50 Ceremony",
    caption: "Founding Mentors & Distinguished Guests Sharing Reminiscences of Five Decades",
    category: "Memories & Milestones",
  },
  {
    id: "moments-felicitation",
    src: "/images/golden_jubilee/photo-felicitation-audience.jpg",
    alt: "Felicitation of founding professors and active gathering of alumni, researchers, and students",
    caption: "Felicitation of Founding Pioneers alongside Alumni, Research Scholars, and Students",
    category: "Felicitation & Alumni",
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

        {/* Dynamic Photo Collage & Visual Chronicle */}
        <section className="space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ice-border pb-4">
            <div>
              <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
                30 January 2026 · School of Marine Sciences Auditorium, Lakeside Campus
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1 flex items-center gap-2.5">
                <Camera className="w-6 h-6 text-gold-dark shrink-0" />
                Curtain Raiser Ceremony &amp; Commemoration Moments
              </h2>
            </div>
            <span className="self-start sm:self-auto rounded-full bg-navy text-gold px-3.5 py-1 text-xs font-heading font-bold uppercase tracking-wider shadow-sm">
              MG @ 50 Moments
            </span>
          </div>

          {/* Editorial Collage Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-stretch">
            {/* Left Large Showcase: Inaugural Ceremony */}
            <figure className="lg:col-span-7 bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden flex flex-col group transition hover:shadow-xl">
              <div className="relative aspect-[16/10.5] sm:aspect-[16/10] overflow-hidden bg-navy-dark">
                <Image
                  src={GOLDEN_JUBILEE_PHOTOS[0].src}
                  alt={GOLDEN_JUBILEE_PHOTOS[0].alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  priority
                  className="object-cover object-center group-hover:scale-[1.02] transition duration-500"
                />
              </div>
              <figcaption className="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-2.5 bg-white">
                <div>
                  <div className="mb-2">
                    <span className="inline-block rounded-full bg-navy text-gold-light border border-gold/30 text-[11px] font-heading font-bold px-3 py-0.5 uppercase tracking-wider">
                      {GOLDEN_JUBILEE_PHOTOS[0].category}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-heading font-bold text-navy leading-snug">
                    {GOLDEN_JUBILEE_PHOTOS[0].caption}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Formally inaugurated by founding leaders, faculty, and research guides commemorating 50 golden years of academic and scientific leadership.
                </p>
              </figcaption>
            </figure>

            {/* Right Large Showcase: Curtain Raiser Stage */}
            <figure className="lg:col-span-5 bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden flex flex-col group transition hover:shadow-xl">
              <div className="relative aspect-[16/10.5] sm:aspect-[16/10] overflow-hidden bg-navy-dark">
                <Image
                  src={GOLDEN_JUBILEE_PHOTOS[1].src}
                  alt={GOLDEN_JUBILEE_PHOTOS[1].alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover object-center group-hover:scale-[1.02] transition duration-500"
                />
              </div>
              <figcaption className="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-2.5 bg-white">
                <div>
                  <div className="mb-2">
                    <span className="inline-block rounded-full bg-ice text-teal border border-teal/25 text-[11px] font-heading font-bold px-3 py-0.5 uppercase tracking-wider">
                      {GOLDEN_JUBILEE_PHOTOS[1].category}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-heading font-bold text-navy leading-snug">
                    {GOLDEN_JUBILEE_PHOTOS[1].caption}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Address highlighting five decades of oceanic explorations, national collaborative projects, and emerging polar geoscience frontiers.
                </p>
              </figcaption>
            </figure>

            {/* Bottom Row - Split Highlights 1 */}
            <figure className="lg:col-span-6 bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden flex flex-col group transition hover:shadow-xl">
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <Image
                  src={GOLDEN_JUBILEE_PHOTOS[2].src}
                  alt={GOLDEN_JUBILEE_PHOTOS[2].alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain sm:object-cover object-center group-hover:scale-[1.02] transition duration-500"
                />
              </div>
              <figcaption className="p-5 sm:p-6 bg-white space-y-2">
                <div>
                  <span className="inline-block rounded-full bg-navy text-gold-light border border-gold/30 text-[11px] font-heading font-bold px-3 py-0.5 uppercase tracking-wider mb-2">
                    {GOLDEN_JUBILEE_PHOTOS[2].category}
                  </span>
                  <p className="text-sm sm:text-base font-heading font-bold text-navy leading-snug">
                    {GOLDEN_JUBILEE_PHOTOS[2].caption}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Senior faculty and department alumni recounting milestones from the division&apos;s inception in 1976 through its departmental elevation in 1996 to today.
                </p>
              </figcaption>
            </figure>

            {/* Bottom Row - Split Highlights 2 */}
            <figure className="lg:col-span-6 bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden flex flex-col group transition hover:shadow-xl">
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <Image
                  src={GOLDEN_JUBILEE_PHOTOS[3].src}
                  alt={GOLDEN_JUBILEE_PHOTOS[3].alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain sm:object-cover object-center group-hover:scale-[1.02] transition duration-500"
                />
              </div>
              <figcaption className="p-5 sm:p-6 bg-white space-y-2">
                <div>
                  <span className="inline-block rounded-full bg-ice text-teal border border-teal/25 text-[11px] font-heading font-bold px-3 py-0.5 uppercase tracking-wider mb-2">
                    {GOLDEN_JUBILEE_PHOTOS[3].category}
                  </span>
                  <p className="text-sm sm:text-base font-heading font-bold text-navy leading-snug">
                    {GOLDEN_JUBILEE_PHOTOS[3].caption}
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Honouring founding professors and celebrating with multi-generational alumni serving across premier research organizations (NCPOR, INCOIS, NCESS, NIO) and academia.
                </p>
              </figcaption>
            </figure>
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
