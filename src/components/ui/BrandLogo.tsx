"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BRAND_ASSETS, type BrandAssetSize } from "@/config/brand";
import { InstitutionalLogos } from "@/components/layout/InstitutionalLogos";

export type BrandLogoVariant = "geocon" | "geocon-white" | "dept" | "institutions";

export function BrandLogo({
  variant = "geocon",
  size = "sm",
  surface = "dark",
  onDark,
  shine = false,
  shineDelay = "0s",
  priority = false,
  subtleGlow = false,
  alt,
  className = "",
  imgClassName = "",
  displayWidth,
  displayHeight,
}: {
  variant?: BrandLogoVariant;
  size?: BrandAssetSize;
  surface?: "dark" | "light";
  onDark?: boolean;
  shine?: boolean;
  shineDelay?: string;
  priority?: boolean;
  subtleGlow?: boolean;
  alt?: string;
  className?: string;
  imgClassName?: string;
  displayWidth?: number;
  displayHeight?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (!shine) return;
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
  }, [shine]);

  if (variant === "institutions") {
    return (
      <InstitutionalLogos
        compact={size === "xs" || size === "sm"}
        variant={surface}
        className={className}
      />
    );
  }

  const isDarkSurface = onDark ?? surface === "dark";
  const assetKey = variant === "geocon-white" ? "geocon" : variant;
  const assetGroup = BRAND_ASSETS[assetKey];
  const spec =
    assetKey === "geocon" && !(variant === "geocon-white" || isDarkSurface)
      ? BRAND_ASSETS.geocon.lightSizes[size]
      : assetGroup.sizes[size];
  const resolvedAlt = alt ?? assetGroup.alt;
  const w = displayWidth ?? spec.displayWidth;
  const h = displayHeight;
  const isDept = assetKey === "dept";

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        isDept ? "rounded-full" : ""
      } ${
        subtleGlow && isDept ? "drop-shadow-[0_4px_14px_rgba(200,150,46,0.34)]" : ""
      } ${subtleGlow && !isDept ? "drop-shadow-[0_4px_14px_rgba(0,0,0,0.28)]" : ""} ${className}`}
    >
      <div
        className={`relative overflow-hidden ${isDept ? "rounded-full" : "rounded-md"}`}
        style={{
          maxWidth: "100%",
          width: w,
          ...(h ? { height: h } : { aspectRatio: isDept ? "1 / 1" : "6708 / 1240" }),
        }}
      >
        <Image
          src={spec.src}
          alt={resolvedAlt}
          width={spec.width}
          height={spec.height}
          priority={priority}
          className={`w-full h-auto object-contain ${isDept ? "rounded-full aspect-square" : ""} ${imgClassName}`}
        />
        {shine && (
          <div
            aria-hidden="true"
            style={
              isDept
                ? {
                    WebkitMaskImage: `url('${spec.src}')`,
                    maskImage: `url('${spec.src}')`,
                    WebkitMaskSize: "contain",
                    maskSize: "contain",
                    WebkitMaskRepeat: "no-repeat",
                    maskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                    maskPosition: "center",
                  }
                : undefined
            }
            className={`pointer-events-none absolute inset-0 overflow-hidden ${
              isDept ? "rounded-full" : ""
            }`}
          >
            <div
              style={shineDelay !== "0s" ? { animationDelay: shineDelay } : undefined}
              className={`logo-shine-band absolute -inset-y-4 w-1/3 bg-gradient-to-r from-transparent ${
                isDept ? "via-white/50" : "via-white/65"
              } to-transparent ${inView ? "" : "[animation-play-state:paused]"}`}
            />
          </div>
        )}
      </div>
    </div>
  );
}
