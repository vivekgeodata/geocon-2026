"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Pause, Play, X } from "lucide-react";

interface PosterSlide {
  id: string;
  src: string;
  badge: string;
  title: string;
  subtitle: string;
}

const SPEAKER_POSTERS: PosterSlide[] = [
  {
    id: "plenary-day-1",
    src: "/images/posters/plenary-talks-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Plenary Talks",
    subtitle: "Prof. Sunil Kumar Singh (NIO, Goa) & Dr. Thamban Meloth (NCPOR, Goa)",
  },
  {
    id: "panel-day-1",
    src: "/images/posters/panel-discussion-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Special Panel Discussion",
    subtitle: "India's National Missions in Earth System Science & the Blue Economy",
  },
  {
    id: "invited-day-1",
    src: "/images/posters/invited-talks-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Invited Talks — Session 1",
    subtitle: "Theme 1: Solid Earth Geosciences and Tectonic Processes",
  },
  {
    id: "invited-day-2-a",
    src: "/images/posters/invited-speakers-day-2-a.jpg",
    badge: "Day 2 · 18 Dec",
    title: "Invited Speakers — Sessions 2, 4, 5 & Special Talk",
    subtitle: "Ocean–Climate, Polar Sciences, AI & ML Technologies & National R&D",
  },
  {
    id: "invited-day-2-b",
    src: "/images/posters/invited-speakers-day-2-b.jpg",
    badge: "Day 2 · 18 Dec",
    title: "Invited Speakers — Sessions 3 & 6",
    subtitle: "Theme 5: Marine Sciences & Theme 3: Geophysics, Geodesy",
  },
  {
    id: "invited-day-3",
    src: "/images/posters/invited-speakers-day-3.jpg",
    badge: "Day 3 · 19 Dec",
    title: "Invited Speakers — Sessions 7 & 8",
    subtitle: "Marine Geological Processes, Coastal Geohazards & Planetary Analogues",
  },
];

export function SpeakerPostersCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (paused || lightboxIndex !== null) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SPEAKER_POSTERS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % SPEAKER_POSTERS.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + SPEAKER_POSTERS.length) % SPEAKER_POSTERS.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex]);

  const goPrev = () =>
    setActive((prev) => (prev - 1 + SPEAKER_POSTERS.length) % SPEAKER_POSTERS.length);
  const goNext = () => setActive((prev) => (prev + 1) % SPEAKER_POSTERS.length);

  const current = SPEAKER_POSTERS[active];

  return (
    <section className="bg-ice-soft border-y border-ice-border py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
              Featured Sessions &amp; Speakers
            </p>
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              Plenary, Panel &amp; Invited Speaker Lineup
            </h2>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
              className="btn-touch h-9 rounded-full border border-ice-border bg-white px-3.5 text-xs font-heading font-bold text-navy hover:bg-ice transition"
            >
              {paused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-teal shrink-0" />
                  Play
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-teal shrink-0" />
                  Pause
                </>
              )}
            </button>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous speaker poster"
              className="w-9 h-9 rounded-full border border-ice-border bg-white flex items-center justify-center text-navy hover:bg-navy hover:text-white transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next speaker poster"
              className="w-9 h-9 rounded-full border border-ice-border bg-white flex items-center justify-center text-navy hover:bg-navy hover:text-white transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Sliding Showcase */}
        <div
          className="bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Sliding Poster Viewport */}
            <div className="lg:col-span-7 relative bg-navy overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${active * 100}%)` }}
              >
                {SPEAKER_POSTERS.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="w-full shrink-0 flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-navy-dark via-navy to-ocean"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group relative rounded-2xl overflow-hidden shadow-2xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-gold"
                      aria-label={`View full size: ${slide.title}`}
                    >
                      <img
                        src={slide.src}
                        alt={`${slide.title} — ${slide.subtitle}`}
                        className="w-full max-h-[460px] object-contain bg-navy-dark transition-transform duration-300 group-hover:scale-[1.015]"
                      />
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-navy/85 backdrop-blur-sm text-white border border-white/20 px-3 py-1 text-[11px] font-heading font-bold opacity-90 group-hover:opacity-100">
                        <Expand className="w-3.5 h-3.5 text-gold" />
                        Zoom
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Slide Details + Quick Selector */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-gold/20 border border-gold/40 px-3 py-1 text-xs font-heading font-extrabold text-navy">
                    {current.badge}
                  </span>
                  <span className="text-xs font-heading font-bold text-slate-400">
                    {active + 1} / {SPEAKER_POSTERS.length}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-heading font-extrabold text-navy leading-snug">
                  {current.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{current.subtitle}</p>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(active)}
                  className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-teal hover:text-navy transition pt-1"
                >
                  <Expand className="w-3.5 h-3.5" />
                  Open full-resolution poster
                </button>
              </div>

              {/* Thumbnail Strip */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-400">
                  Select Session Poster
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2">
                  {SPEAKER_POSTERS.map((slide, idx) => {
                    const isSelected = idx === active;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActive(idx)}
                        className={`rounded-xl overflow-hidden border-2 transition text-left ${
                          isSelected
                            ? "border-gold ring-2 ring-gold/30 shadow-sm"
                            : "border-ice-border opacity-70 hover:opacity-100"
                        }`}
                        aria-label={slide.title}
                      >
                        <img
                          src={slide.src}
                          alt={slide.title}
                          className="w-full h-16 object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/90 backdrop-blur-sm p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close poster preview"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex - 1 + SPEAKER_POSTERS.length) % SPEAKER_POSTERS.length
              );
            }}
            aria-label="Previous poster"
            className="hidden sm:flex absolute left-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div
            className="max-w-3xl max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={SPEAKER_POSTERS[lightboxIndex].src}
              alt={SPEAKER_POSTERS[lightboxIndex].title}
              className="max-h-[82vh] w-auto rounded-2xl shadow-2xl border border-white/20 object-contain"
            />
            <p className="text-xs sm:text-sm font-heading font-bold text-white text-center">
              {SPEAKER_POSTERS[lightboxIndex].badge} — {SPEAKER_POSTERS[lightboxIndex].title}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % SPEAKER_POSTERS.length);
            }}
            aria-label="Next poster"
            className="hidden sm:flex absolute right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </section>
  );
}
