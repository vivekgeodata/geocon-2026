"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

interface PosterSlide {
  id: string;
  src: string;
  badge: string;
  title: string;
}

const SPEAKER_POSTERS: PosterSlide[] = [
  {
    id: "plenary-day-1",
    src: "/images/posters/plenary-talks-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Plenary Talks",
  },
  {
    id: "panel-day-1",
    src: "/images/posters/panel-discussion-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Special Panel Discussion",
  },
  {
    id: "invited-day-1",
    src: "/images/posters/invited-talks-day-1.jpg",
    badge: "Day 1 · 17 Dec",
    title: "Invited Talks — Session 1",
  },
  {
    id: "invited-day-2-a",
    src: "/images/posters/invited-speakers-day-2-a.jpg",
    badge: "Day 2 · 18 Dec",
    title: "Invited Speakers — Sessions 2, 4 & 5",
  },
  {
    id: "invited-day-2-b",
    src: "/images/posters/invited-speakers-day-2-b.jpg",
    badge: "Day 2 · 18 Dec",
    title: "Invited Speakers — Sessions 3 & 6",
  },
  {
    id: "invited-day-3",
    src: "/images/posters/invited-speakers-day-3.jpg",
    badge: "Day 3 · 19 Dec",
    title: "Invited Speakers — Sessions 7 & 8",
  },
];

export function SpeakerPostersCarousel({
  embeddedInHero = false,
}: {
  embeddedInHero?: boolean;
}) {
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const pages = [SPEAKER_POSTERS.slice(0, 3), SPEAKER_POSTERS.slice(3, 6)];

  useEffect(() => {
    if (paused || lightboxIndex !== null) return;
    const timer = setInterval(() => {
      setPage((prev) => (prev + 1) % pages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, lightboxIndex, pages.length]);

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

  const goPrev = () => setPage((prev) => (prev - 1 + pages.length) % pages.length);
  const goNext = () => setPage((prev) => (prev + 1) % pages.length);

  return (
    <div
      className={embeddedInHero ? "pt-2" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <p className="text-[11px] font-heading font-bold tracking-[0.2em] uppercase text-gold-light">
            Featured Sessions
          </p>
          <h2 className="text-lg sm:text-xl font-heading font-extrabold text-white">
            Plenary, Panel &amp; Invited Speakers
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous poster"
            className="w-9 h-9 rounded-full border border-white/25 bg-white/10 text-white hover:bg-gold hover:text-navy hover:border-gold flex items-center justify-center transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next poster"
            className="w-9 h-9 rounded-full border border-white/25 bg-white/10 text-white hover:bg-gold hover:text-navy hover:border-gold flex items-center justify-center transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Clean Horizontal Sliding Strip */}
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(-${page * 100}%)`,
          }}
        >
          {pages.map((group, pageIdx) => (
            <div
              key={pageIdx}
              className="w-full shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {group.map((slide, itemIdx) => {
                const globalIdx = pageIdx * 3 + itemIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setLightboxIndex(globalIdx)}
                    className="group relative rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 hover:border-gold/70 overflow-hidden text-left transition-all duration-300 shadow-lg"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-navy-dark">
                      <img
                        src={slide.src}
                        alt={slide.title}
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy-dark/90 via-navy-dark/40 to-transparent" />
                      <span className="absolute top-3 left-3 rounded-full bg-gold text-navy px-2.5 py-0.5 text-[10px] font-heading font-extrabold shadow">
                        {slide.badge}
                      </span>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-navy/85 border border-white/20 px-2.5 py-1 text-[10px] font-heading font-bold text-white opacity-90 group-hover:opacity-100">
                        <Expand className="w-3 h-3 text-gold" />
                        View
                      </span>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-xs sm:text-sm font-heading font-bold text-white truncate">
                        {slide.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Dot Indicators */}
      <div className="flex items-center justify-center gap-1.5 mt-4">
        {pages.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setPage(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              idx === page ? "w-6 bg-gold" : "w-1.5 bg-white/30 hover:bg-white/60"
            }`}
          />
        ))}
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
    </div>
  );
}
