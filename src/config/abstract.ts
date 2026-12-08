export const ABSTRACT_LIMITS = {
  maxAuthors: 10,
  maxAffiliations: 6,
  authorNameMin: 1,
  authorNameMax: 80,
  affiliationDeptMax: 160,
  affiliationInstMin: 2,
  affiliationInstMax: 220,
  titleMin: 10,
  titleMax: 250,
  minKeywords: 3,
  maxKeywords: 6,
  keywordMinLength: 2,
  keywordMaxLength: 40,
  keywordsRequired: true,
  bodyMinChars: 50,
  bodyMaxChars: 6000,
  softWordTarget: 300,
  warnWordAbove: 300,
  redWordAbove: 350,
  hardWordCap: 500,
} as const;

export const ABSTRACT_MESSAGES = {
  lockPolicy:
    "You can edit your abstract until you submit your payment details. Once both are submitted, your registration is locked and our team will reach you shortly.",
  legacyAuthorsBanner:
    "Previously entered, please re-enter in the fields below",
  draftRestored:
    "Draft restored from your browser's local storage.",
  emailNotice:
    "This email will be printed in the Abstract Volume under your abstract.",
} as const;

export const FOCAL_THEME_OPTIONS = [
  "Theme 1: Solid Earth Geosciences and Tectonic Processes",
  "Theme 2: Marine Geological Processes, Sedimentology and Basin Evolution",
  "Theme 3: Geophysics, Geodesy and Earth Observation",
  "Theme 4: Ocean–Climate–Earth System Interactions",
  "Theme 5: Marine Sciences, Oceanography and Meteorology",
  "Theme 6: Earth and Marine Resources, Exploration and Sustainable Utilisation",
  "Theme 7: Coastal and Environmental Geohazards",
  "Theme 8: Polar Sciences and Emerging Frontiers",
  "Theme 9: AI & ML Technologies in Geosciences",
] as const;

export type FocalThemeOption = (typeof FOCAL_THEME_OPTIONS)[number];

export const GEOSCIENCE_SYMBOLS: ReadonlyArray<{
  symbol: string;
  label: string;
}> = [
  { symbol: "°", label: "Degree (°)" },
  { symbol: "±", label: "Plus-minus (±)" },
  { symbol: "µ", label: "Micro (µ)" },
  { symbol: "×", label: "Multiply (×)" },
  { symbol: "≈", label: "Approximately (≈)" },
  { symbol: "≤", label: "Less than or equal (≤)" },
  { symbol: "≥", label: "Greater than or equal (≥)" },
  { symbol: "α", label: "Alpha (α)" },
  { symbol: "β", label: "Beta (β)" },
  { symbol: "δ", label: "Delta (δ)" },
  { symbol: "λ", label: "Lambda (λ)" },
  { symbol: "²", label: "Superscript 2 (²)" },
  { symbol: "³", label: "Superscript 3 (³)" },
  { symbol: "₂", label: "Subscript 2 (₂)" },
  { symbol: "₄", label: "Subscript 4 (₄)" },
  { symbol: "¹⁸", label: "Superscript 18 (¹⁸)" },
  { symbol: "‰", label: "Per mille (‰)" },
  { symbol: "–", label: "En dash (–)" },
  { symbol: "—", label: "Em dash (—)" },
  { symbol: "‘", label: "Left single quote (‘)" },
  { symbol: "’", label: "Right single quote (’)" },
  { symbol: "“", label: "Left double quote (“)" },
  { symbol: "”", label: "Right double quote (”)" },
];
