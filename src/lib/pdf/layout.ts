/**
 * Forensic PDF geometry, typography, and color specification (all values in PDF points, 72 pt = 1 inch).
 * Measured directly from /content-source/Abstract_Volume_Page_Sample_2024.pdf.
 * See /content-source/PDF_SPEC.md for full extraction measurements.
 */

export const PDF_PAGE = {
  width: 612.0, // US Letter 8.5 in
  height: 792.0, // US Letter 11.0 in
  marginLeft: 100.56,
  marginRight: 72.0,
  contentRight: 540.12, // width - marginRight (72.0) = 540.0 .. 540.12
  contentWidth: 439.56, // 540.12 - 100.56
  contentCenterX: 320.34, // (100.56 + 540.12) / 2
  titleFirstBaselineY: 113.76,
  maxContentBaselineY: 718.0, // safe 24pt buffer above footer rule (742.0)
} as const;

export const PDF_COLORS = {
  ink: "#000000",
  ruleBlue: "#2E75B6", // rgb(0.180, 0.459, 0.714)
  pageBoxNavy: "#2F5597", // rgb(0.184, 0.333, 0.592)
  linkBlue: "#0000FF",
  white: "#FFFFFF",
} as const;

export const PDF_HEADER = {
  textRightX: 488.4,
  textBaselineY: 56.52,
  fontSize: 10.22,
  ruleX1: 75.0,
  ruleX2: 539.25,
  ruleY: 77.95,
  ruleWidth: 0.5,
  sampleLogo: {
    x: 497.25,
    y: 33.0,
    width: 42.75,
    height: 42.75,
  },
  geoconLogo: {
    rightX: 540.0,
    topY: 43.0,
    maxWidth: 116.0,
    height: 21.44, // preserves 6708:1240 aspect ratio
    textClearGap: 10.0,
  },
} as const;

export const PDF_FOOTER = {
  ruleX1: 72.0,
  ruleX2: 536.25,
  ruleY: 742.0,
  ruleWidth: 1.0,
  textRightX: 535.92,
  textBaselineY: 752.4,
  textFontSize: 10.33,
  pageBoxX: 539.25,
  pageBoxY: 741.445,
  pageBoxWidth: 36.0,
  pageBoxHeight: 22.5,
  pageNumFontSize: 10.2,
  pageNumBaselineY: 756.6,
} as const;

export const PDF_TYPOGRAPHY = {
  title: {
    fontSize: 11.65,
    lineStep: 17.52,
    gapAfterToAuthors: 23.52,
  },
  authors: {
    fontSize: 11.15,
    lineStep: 16.08,
    supSizeRatio: 0.63,
    supBaselineLift: 4.92,
    gapAfterToAffil: 16.44,
  },
  affiliations: {
    fontSize: 9.85,
    lineStep: 16.08,
    supSizeRatio: 0.63,
    supBaselineLift: 3.8,
    gapAfterToEmail: 17.28,
  },
  email: {
    fontSize: 9.2,
    lineStep: 16.08,
    underlineOffsetY: 1.5,
    underlineWidth: 0.48,
    gapAfterToBody: 13.44,
  },
  body: {
    fontSize: 9.65,
    lineStep: 16.08,
    paragraphGap: 6.0, // total step between paragraphs = 16.08 + 6.0 = 22.08
    gapBeforeKeywords: 6.0, // total baseline step = 22.08
  },
  keywords: {
    fontSize: 9.65,
    lineStep: 16.08,
  },
  legacyAuthors: {
    fontSize: 10.5,
    lineStep: 16.08,
    gapAfter: 16.44,
  },
} as const;

export const PDF_FONT_PATHS = {
  roman: "public/fonts/Domitian-Roman.otf",
  bold: "public/fonts/Domitian-Bold.otf",
  italic: "public/fonts/Domitian-Italic.otf",
  boldItalic: "public/fonts/Domitian-BoldItalic.otf",
  fallback: "public/fonts/DejaVuSerif.ttf",
} as const;
