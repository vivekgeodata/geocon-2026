import { SITE_CONFIG } from "@/config/site";

export const BRAND_ASSETS = {
  geocon: {
    alt: `${SITE_CONFIG.shortName} ${SITE_CONFIG.fullName}`,
    aspectRatio: 6708 / 1240,
    needsLightPlateOnDark: false,
    /** White-theme 520x96 PNG for dark navy email headers and PDF banners */
    darkPngPath: "/images/brand/geocon-white-520.png",
    /** Dark-theme 520x96 PNG for white-paper PDFs (Abstract Volume) */
    pngPath: "/images/brand/geocon-520.png",
    pngWidth: 520,
    pngHeight: 96,
    sizes: {
      xs: { src: "/images/brand/geocon-white-240.png", width: 240, height: 44, displayWidth: 152, displayHeight: 28 },
      sm: { src: "/images/brand/geocon-white-320.webp", width: 320, height: 59, displayWidth: 192, displayHeight: 36 },
      md: { src: "/images/brand/geocon-white-520.webp", width: 520, height: 96, displayWidth: 248, displayHeight: 46 },
      lg: { src: "/images/brand/geocon-white-840.webp", width: 840, height: 155, displayWidth: 324, displayHeight: 60 },
    },
    lightSizes: {
      xs: { src: "/images/brand/geocon-240.png", width: 240, height: 44, displayWidth: 152, displayHeight: 28 },
      sm: { src: "/images/brand/geocon-320.webp", width: 320, height: 59, displayWidth: 192, displayHeight: 36 },
      md: { src: "/images/brand/geocon-520.webp", width: 520, height: 96, displayWidth: 248, displayHeight: 46 },
      lg: { src: "/images/brand/geocon-840.webp", width: 840, height: 155, displayWidth: 324, displayHeight: 60 },
    },
  },
  dept: {
    alt: SITE_CONFIG.brandLogoAlt,
    aspectRatio: 1,
    needsLightPlateOnDark: false,
    pngPath: "/images/brand/logo-160.png",
    pngWidth: 160,
    pngHeight: 160,
    sizes: {
      xs: { src: "/images/brand/logo-96.png", width: 96, height: 96, displayWidth: 36, displayHeight: 36 },
      sm: { src: "/images/brand/logo-128.png", width: 128, height: 128, displayWidth: 48, displayHeight: 48 },
      md: { src: "/images/brand/logo-160.png", width: 160, height: 160, displayWidth: 68, displayHeight: 68 },
      lg: { src: "/images/brand/logo-420.webp", width: 420, height: 420, displayWidth: 128, displayHeight: 128 },
    },
  },
  ogImage: {
    path: "/images/brand/og-image.png",
    width: 1200,
    height: 630,
    alt: `${SITE_CONFIG.shortName} ${SITE_CONFIG.fullName} (${SITE_CONFIG.brandLogoAlt})`,
  },
} as const;

export type BrandAssetSize = "xs" | "sm" | "md" | "lg";

export function getBrandLogoUrl(
  variant: "geocon" | "geocon-white" | "dept" = "geocon-white",
  onDark = true
): string {
  const assetPath =
    variant === "dept"
      ? BRAND_ASSETS.dept.pngPath
      : variant === "geocon-white" || onDark
        ? BRAND_ASSETS.geocon.darkPngPath
        : BRAND_ASSETS.geocon.pngPath;
  return `${SITE_CONFIG.siteUrl}${assetPath}`;
}
