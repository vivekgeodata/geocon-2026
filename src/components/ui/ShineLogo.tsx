"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SITE_CONFIG } from "@/config/site";
import { BRAND_ASSETS } from "@/config/brand";

export function ShineLogo({
  size = 48,
  src = BRAND_ASSETS.dept.sizes.sm.src,
  alt = SITE_CONFIG.brandLogoAlt,
  priority = false,
  className = "",
  shine = true,
  subtleGlow = false,
}: {
  size?: number;
  src?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
  shine?: boolean;
  subtleGlow?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full select-none ${
        subtleGlow ? "drop-shadow-[0_4px_14px_rgba(200,150,46,0.34)]" : ""
      } ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        priority={priority}
        className="w-full h-full object-contain rounded-full"
      />
      {shine && (
        <div
          aria-hidden="true"
          style={{
            WebkitMaskImage: `url('${src}')`,
            maskImage: `url('${src}')`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <div
            className={`logo-shine-band absolute -inset-y-4 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent ${
              inView ? "" : "[animation-play-state:paused]"
            }`}
          />
        </div>
      )}
    </div>
  );
}
