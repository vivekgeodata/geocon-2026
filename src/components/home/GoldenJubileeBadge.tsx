"use client";

import React, { useEffect, useState } from "react";
import { ShineLogo } from "@/components/ui/ShineLogo";

const LAUREL_ANGLES = [-68, -50, -32, -14, 4, 22, 40, 58];

export function GoldenJubileeBadge() {
  const [flipped, setFlipped] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const interval = setInterval(() => {
      setFlipped((f) => !f);
    }, 5500);
    return () => clearInterval(interval);
  }, [paused, reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-4">
        <div className="relative flex flex-col items-center justify-center w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gold-gradient border-[3px] border-[#FFF5D1] shadow-[0_20px_50px_rgba(200,150,46,0.55)] ring-4 ring-gold/30">
          <div className="text-center text-navy px-3">
            <span className="block text-[9px] font-heading font-extrabold tracking-[0.22em] uppercase text-navy/85">
              Golden Jubilee
            </span>
            <span className="block mt-0.5 text-4xl sm:text-5xl font-heading font-extrabold leading-none">
              50
            </span>
            <span className="block mt-0.5 text-[10px] sm:text-xs font-heading font-extrabold tracking-[0.3em] uppercase text-navy">
              Years
            </span>
            <span className="mt-1.5 inline-flex items-center rounded-full bg-navy text-gold-light px-2.5 py-0.5 text-[9px] sm:text-[10px] font-heading font-bold">
              1976 &ndash; 2026
            </span>
          </div>
        </div>
        <ShineLogo
          size={156}
          src="/images/brand/logo-420.webp"
          priority
          shine={false}
          subtleGlow
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex flex-col items-center justify-center gap-2 select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative flex items-center justify-center w-52 h-52 sm:w-72 sm:h-72 lg:w-[310px] lg:h-[310px] animate-float-slow">
        {/* 1. Ambient Radial Golden Aura */}
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full bg-gold/30 blur-3xl pointer-events-none"
        />

        {/* 2. Soft Conic Sunburst Rays behind Crest */}
        <div
          aria-hidden="true"
          className="animate-spin-reverse-slow absolute inset-1 rounded-full opacity-35 pointer-events-none"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(247,223,148,0.26) 0deg 8deg, transparent 8deg 24deg)",
            maskImage: "radial-gradient(circle, black 35%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(circle, black 35%, transparent 72%)",
          }}
        />

        {/* 3. Outer Rotating Compass & Degree Halo SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="animate-spin-slow absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="haloGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8DF96" />
              <stop offset="50%" stopColor="#C8962E" />
              <stop offset="100%" stopColor="#F2CF74" />
            </linearGradient>
          </defs>
          <circle
            cx="160"
            cy="160"
            r="150"
            fill="none"
            stroke="url(#haloGrad)"
            strokeWidth="1.25"
            strokeDasharray="3 7"
            opacity="0.7"
          />
          {Array.from({ length: 24 }).map((_, idx) => {
            const deg = idx * 15;
            const major = idx % 6 === 0;
            return (
              <line
                key={deg}
                x1="160"
                y1={major ? "4" : "8"}
                x2="160"
                y2={major ? "16" : "13"}
                stroke="#F7DF94"
                strokeWidth={major ? "2" : "1"}
                opacity={major ? "0.95" : "0.45"}
                transform={`rotate(${deg} 160 160)`}
              />
            );
          })}
        </svg>

        {/* 4. Symmetrical Golden Jubilee Laurel Wreath SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="absolute inset-0 w-full h-full drop-shadow-[0_4px_14px_rgba(200,150,46,0.45)] pointer-events-none"
        >
          <defs>
            <linearGradient id="laurelGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF0B8" />
              <stop offset="45%" stopColor="#E5BC5B" />
              <stop offset="100%" stopColor="#A6791B" />
            </linearGradient>
          </defs>
          <path
            d="M 134 274 A 118 118 0 0 1 62 84"
            fill="none"
            stroke="url(#laurelGold)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 186 274 A 118 118 0 0 0 258 84"
            fill="none"
            stroke="url(#laurelGold)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {LAUREL_ANGLES.map((angle, idx) => {
            const rad = ((180 - angle) * Math.PI) / 180;
            const lx = Number((160 + 118 * Math.cos(rad)).toFixed(2));
            const ly = Number((160 + 118 * Math.sin(rad)).toFixed(2));
            const lx2 = Number((lx + 6).toFixed(2));
            const ly2 = Number((ly - 3).toFixed(2));
            const rx = Number((160 - 118 * Math.cos(rad)).toFixed(2));
            const ry = ly;
            const rx2 = Number((rx - 6).toFixed(2));

            return (
              <g key={idx}>
                <ellipse
                  cx={lx}
                  cy={ly}
                  rx="10.5"
                  ry="4.2"
                  fill="url(#laurelGold)"
                  transform={`rotate(${angle - 35} ${lx} ${ly})`}
                />
                <ellipse
                  cx={lx2}
                  cy={ly2}
                  rx="8.5"
                  ry="3.6"
                  fill="url(#laurelGold)"
                  transform={`rotate(${angle + 22} ${lx2} ${ly2})`}
                />
                <ellipse
                  cx={rx}
                  cy={ry}
                  rx="10.5"
                  ry="4.2"
                  fill="url(#laurelGold)"
                  transform={`rotate(${-angle + 35} ${rx} ${ry})`}
                />
                <ellipse
                  cx={rx2}
                  cy={ly2}
                  rx="8.5"
                  ry="3.6"
                  fill="url(#laurelGold)"
                  transform={`rotate(${-angle - 22} ${rx2} ${ly2})`}
                />
              </g>
            );
          })}
        </svg>

        {/* 5. 3D Interactive Flip Container */}
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label="Flip between 50 Years badge and M.Sc. Marine Geology Golden Jubilee crest"
          className="relative z-10 w-36 h-36 sm:w-48 sm:h-48 lg:w-[208px] lg:h-[208px] rounded-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-gold-light [perspective:1000px]"
        >
          <div
            className={`relative w-full h-full transition-transform duration-[900ms] ease-in-out [transform-style:preserve-3d] ${
              flipped ? "[transform:rotateY(180deg)]" : "[transform:rotateY(0deg)]"
            }`}
          >
            {/* Front Face: 50 YEARS Beveled Medallion */}
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-gold-gradient border-[3px] border-[#FFF5D1] shadow-[0_20px_50px_rgba(200,150,46,0.55)] ring-4 ring-gold/30 overflow-hidden [backface-visibility:hidden]">
              <div
                aria-hidden="true"
                className="jubilee-sheen pointer-events-none absolute -inset-y-8 w-16 bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full border border-navy/25 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-3 rounded-full border border-white/50 pointer-events-none"
              />
              <div className="relative z-10 flex flex-col items-center justify-center text-center text-navy px-3 sm:px-4">
                <span className="text-[8px] sm:text-[10px] font-heading font-extrabold tracking-[0.22em] sm:tracking-[0.26em] ml-[0.22em] uppercase text-navy/85">
                  Golden Jubilee
                </span>
                <span className="mt-0.5 text-4xl sm:text-[3.5rem] lg:text-6xl font-heading font-extrabold leading-none tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                  50
                </span>
                <span className="mt-0.5 sm:mt-1 text-[10px] sm:text-sm font-heading font-extrabold tracking-[0.3em] sm:tracking-[0.36em] ml-[0.3em] uppercase text-navy">
                  Years
                </span>
                <span className="mt-1.5 sm:mt-2 inline-flex items-center rounded-full bg-navy text-gold-light px-2.5 sm:px-3.5 py-0.5 text-[9px] sm:text-[11px] font-heading font-bold tracking-[0.14em] sm:tracking-[0.18em] shadow-sm">
                  1976 &ndash; 2026
                </span>
              </div>
            </div>

            {/* Back Face: Official Programme HD Crest with Shine */}
            <div className="absolute inset-0 flex items-center justify-center rounded-full shadow-[0_20px_50px_rgba(200,150,46,0.55)] ring-4 ring-gold/40 [transform:rotateY(180deg)] [backface-visibility:hidden] overflow-hidden bg-navy-dark">
              <ShineLogo
                size={208}
                src="/images/brand/logo-420.webp"
                priority
                subtleGlow
                className="!w-full !h-full"
              />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
