import { ABSTRACT_LIMITS, ABSTRACT_MESSAGES, GEOSCIENCE_SYMBOLS } from "@/config/abstract";

export { ABSTRACT_LIMITS, ABSTRACT_MESSAGES, GEOSCIENCE_SYMBOLS };

export type ParticipantCategory =
  | "FACULTY_SCIENTIST"
  | "POST_DOC"
  | "RESEARCH_SCHOLAR"
  | "STUDENT";

export const CATEGORY_LABELS: Record<string, string> = {
  FACULTY_SCIENTIST: "Faculty Members / Scientists",
  POST_DOC: "Post-Docs",
  RESEARCH_SCHOLAR: "Research Scholars / Project Associates",
  STUDENT: "Students",
};

export interface FeesConfig {
  FACULTY_SCIENTIST: number;
  POST_DOC: number;
  RESEARCH_SCHOLAR: number;
  STUDENT: number;
}

export interface ImportantDatesConfig {
  abstractDeadlineLabel: string;
  acceptanceNotification: string;
  registrationDeadline: string;
  conferenceDates: string;
  venueName: string;
  venueAddress: string;
  paymentInstructions: string;
}

export const SITE_CONFIG = {
  shortName: "GEOCON-2026",
  brandLeft: "GEOCON",
  brandRight: "-2026",
  fullName: "Golden Jubilee Conference on Geosciences",
  tagline: "50 Years of Marine Geology at CUSAT: Advancing Earth, Ocean and Climate Sciences",
  heroHeadline: "50 Years of Marine Geology at CUSAT",
  heroSubheadline: "Advancing Earth, Ocean and Climate Sciences",
  jubileeYearsSpan: "1976 – 2026",
  siteUrl: (process.env.NEXT_PUBLIC_APP_URL || "https://geocon-2026.vercel.app").replace(/\/$/, ""),
  websiteDisplay: "www.geoconcusat.in",
  websiteUrl: "https://www.geoconcusat.in",
  contactEmail: "geocon.cusat@gmail.com",
  inquiries: [
    { role: "Convenor", name: "Prof. (Dr.) Sunil P.S.", phone: "+91 98698 01448" },
    { role: "Secretary", name: "Dr. Naveen P.U.", phone: "+91 96567 69939" },
  ],
  smtpFromDefault: "GEOCON-2026 Local Organising Committee <geocon.cusat@gmail.com>",
  spamNotice:
    "Can't find our email? Please check your Spam or Junk folder and mark geocon.cusat@gmail.com as 'Not spam'.",
  brandLogoAlt: "M.Sc. Marine Geology Golden Jubilee, CUSAT",
  adminEmailDefault: "admin@geocon2026.cusat.ac.in",
  adminNameDefault: "GEOCON-2026 Secretariat",
  dashboardPath: "/dashboard",
  qrImagePath: "/payment-qr.png",
  bankDetails: {
    bankName: "Punjab National Bank, DH Road, Ernakulam",
    accountName: "GEOCON 2026",
    accountNumber: "4273000109034898",
    ifsc: "PUNB0427300",
    note: "Please note the transaction ID (UTR) and enter it when you register on the website.",
  },
  location: "Kochi, Keralam – 682016",
  address:
    "Department of Marine Geology and Geophysics, School of Marine Sciences, Cochin University of Science and Technology, Kochi, Keralam – 682016",
  organiserLines: {
    label: "Jointly Organised By",
    department: "Department of Marine Geology and Geophysics",
    subUnits: [
      "School of Marine Sciences",
      "CUSAT-NCPOR Centre for Polar Sciences",
      "Geo-Marine Society (GeMS)",
    ],
    university: "Cochin University of Science and Technology (CUSAT), Kochi, Keralam",
    nationalCentres: [
      "National Centre for Polar and Ocean Research (NCPOR_MOES), Goa",
      "Indian National Centre for Ocean Information Services (INCOIS_MOES), Hyderabad",
      "National Centre for Earth Science Studies (NCESS_MOES), Trivandrum",
    ],
  },
  organisers: [
    "Department of Marine Geology and Geophysics",
    "School of Marine Sciences | CUSAT-NCPOR Centre for Polar Sciences | Geo-Marine Society (GeMS)",
    "Cochin University of Science and Technology (CUSAT), Kerala",
    "National Centre for Polar and Ocean Research (NCPOR), Goa | Indian National Centre for Ocean Information Services (INCOIS), Hyderabad | National Centre for Earth Science Studies (NCESS), Trivandrum",
  ],
  defaultDeadlineIso: "2026-12-08T23:59:59+05:30",
  defaultDeadlineLabel: "8 December 2026",
  defaultFees: {
    FACULTY_SCIENTIST: 2250,
    POST_DOC: 1750,
    RESEARCH_SCHOLAR: 1250,
    STUDENT: 500,
  } satisfies FeesConfig,
  defaultImportantDates: {
    abstractDeadlineLabel: "8 December 2026",
    acceptanceNotification: "12 December 2026",
    registrationDeadline: "17 December 2026",
    conferenceDates: "17, 18, 19 December 2026",
    venueName: "School of Marine Sciences, Lakeside Campus, CUSAT",
    venueAddress:
      "Department of Marine Geology and Geophysics, School of Marine Sciences, Cochin University of Science and Technology, Kochi, Keralam – 682016",
    paymentInstructions:
      "Transfer the registration fees to the official bank account above, then enter your Transaction/UTR ID and payment date below. Your registration will be verified by the Local Organising Committee.",
  } satisfies ImportantDatesConfig,
  abstractSubmissionNote:
    "Abstracts must be submitted strictly through the official GEOCON-2026 website portal. Submissions via email or any other format are not accepted.",
  finalConfirmWarning:
    "Once both your abstract and payment details are submitted, you will not be able to change them. Please review before confirming.",
  submissionLockedMessage:
    "Your abstract and payment details have been submitted successfully. Our team will reach you shortly. Please keep checking your dashboard and your email, including the Spam/Junk folder.",
  abstractWordGuidelines: {
    target: ABSTRACT_LIMITS.softWordTarget,
    warnAbove: ABSTRACT_LIMITS.redWordAbove,
    hardLimit: ABSTRACT_LIMITS.hardWordCap,
  },
  abstractVolume: {
    headerTitle: "Golden Jubilee Conference on Geosciences (GEOCON-2026)",
    datesText: "17–19 December 2026",
    footerVenue: "Abstracts Volume, School of Marine Sciences, CUSAT",
    isbn: "",
    accentColor: "#2E75B6",
    pageBoxColor: "#2F5597",
    linkColor: "#0000FF",
    coverPage: false,
    indexPage: false,
    maxAbstractsPerPart: 75,
  },
  patrons: [
    {
      name: "Dr. T. Srinivasa Kumar",
      designation: "Secretary, MoES, New Delhi",
    },
    {
      name: "Prof. (Dr.) M. Junaid Bushiri",
      designation: "Vice Chancellor, CUSAT, Kochi",
    },
  ],
  advisoryCommittee: [
    {
      name: "Dr. K. K. Ramachandran",
      designation: "Executive Vice President, KSCSTE, Trivandrum",
    },
  ],
} as const;

export type RegistrationStage =
  | "NOT_SUBMITTED"
  | "ABSTRACT_SUBMITTED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

export const STATUS_FLOW_META: Record<
  RegistrationStage,
  {
    label: string;
    percent: number;
    badgeClassName: string;
    dotClassName: string;
  }
> = {
  NOT_SUBMITTED: {
    label: "Not Submitted",
    percent: 20,
    badgeClassName: "bg-slate-100 text-slate-700 border-slate-300",
    dotClassName: "bg-slate-400",
  },
  ABSTRACT_SUBMITTED: {
    label: "Abstract Submitted",
    percent: 40,
    badgeClassName: "bg-sky-50 text-teal-dark border-teal/30",
    dotClassName: "bg-teal",
  },
  PAYMENT_PENDING: {
    label: "Payment Pending",
    percent: 40,
    badgeClassName: "bg-amber-50 text-amber-800 border-amber-300",
    dotClassName: "bg-amber-500",
  },
  PAYMENT_SUBMITTED: {
    label: "Payment Details Submitted",
    percent: 60,
    badgeClassName: "bg-sky-50 text-teal-dark border-teal/40",
    dotClassName: "bg-teal",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    percent: 80,
    badgeClassName: "bg-yellow-50 text-amber-900 border-gold",
    dotClassName: "bg-gold",
  },
  APPROVED: {
    label: "Approved",
    percent: 100,
    badgeClassName: "bg-emerald-50 text-emerald-800 border-emerald-400",
    dotClassName: "bg-emerald-600",
  },
  REJECTED: {
    label: "Rejected",
    percent: 80,
    badgeClassName: "bg-red-50 text-red-800 border-red-400",
    dotClassName: "bg-red-600",
  },
};

export const PROGRESS_STEP_DEFINITIONS = [
  { number: 1, label: "Account Verified", percent: 20 },
  { number: 2, label: "Abstract Submitted", percent: 40 },
  { number: 3, label: "Payment Details Submitted", percent: 60 },
  { number: 4, label: "Under Review", percent: 80 },
  { number: 5, label: "Approved", percent: 100 },
] as const;

export function deriveRegistrationStage(
  hasAbstract: boolean,
  paymentStatus?: string | null
): RegistrationStage {
  if (paymentStatus === "APPROVED") return "APPROVED";
  if (paymentStatus === "REJECTED") return "REJECTED";
  if (paymentStatus === "PENDING") {
    return hasAbstract ? "UNDER_REVIEW" : "PAYMENT_SUBMITTED";
  }
  if (hasAbstract) return "PAYMENT_PENDING";
  return "NOT_SUBMITTED";
}

export function getRegistrationProgress(
  hasAbstract: boolean,
  paymentStatus?: string | null
) {
  const stage = deriveRegistrationStage(hasAbstract, paymentStatus);
  const meta = STATUS_FLOW_META[stage];

  let statusMessage =
    "Account verified. Please submit your abstract and payment details to complete registration.";
  if (stage === "APPROVED") {
    statusMessage =
      "Your registration is approved! Download your official confirmation PDF below.";
  } else if (stage === "REJECTED") {
    statusMessage =
      "Your payment verification was rejected. Please review the committee remark and resubmit your transaction details.";
  } else if (stage === "UNDER_REVIEW") {
    statusMessage = SITE_CONFIG.submissionLockedMessage;
  } else if (stage === "PAYMENT_SUBMITTED") {
    statusMessage =
      "Payment details submitted. Submit your abstract below to complete your registration.";
  } else if (stage === "PAYMENT_PENDING") {
    statusMessage =
      "Abstract submitted! Complete your fees payment and enter your transaction details below.";
  }

  return {
    stage,
    label: meta.label,
    percent: meta.percent,
    statusMessage,
    isApproved: stage === "APPROVED",
    isRejected: stage === "REJECTED",
  };
}
