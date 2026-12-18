"use client";

import React, { useEffect, useState } from "react";
import { Expand, X } from "lucide-react";

export function ValedictoryPosterCard() {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  return (
    <div className="pt-2">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <p className="text-[11px] font-heading font-bold tracking-[0.2em] uppercase text-gold-light">
            Day 3 · 19 December 2026 · 03:00 – 04:00 PM
          </p>
          <h2 className="text-lg sm:text-xl font-heading font-extrabold text-white">
            Valedictory Function
          </h2>
        </div>
      </div>

      <div className="max-w-md mx-auto">
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="group relative w-full rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 hover:border-gold/70 overflow-hidden text-left transition-all duration-300 shadow-2xl"
          aria-label="View full size Valedictory Function poster"
        >
          <div className="relative w-full overflow-hidden bg-navy-dark">
            <img
              src="/images/posters/valedictory-function.jpg"
              alt="GEOCON-2026 Valedictory Function — Chief Guest Dr. K. K. Ramachandran and Guest of Honour Prof. P. Seralathan"
              className="w-full h-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-navy/85 border border-white/20 px-3 py-1 text-[11px] font-heading font-bold text-white opacity-90 group-hover:opacity-100">
              <Expand className="w-3.5 h-3.5 text-gold" />
              Zoom
            </span>
          </div>
        </button>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/90 backdrop-blur-sm p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close poster preview"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="max-w-3xl max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src="/images/posters/valedictory-function.jpg"
              alt="GEOCON-2026 Valedictory Function Poster"
              className="max-h-[84vh] w-auto rounded-2xl shadow-2xl border border-white/20 object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
