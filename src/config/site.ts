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
  delegateConfirmWarning:
    "Once your payment details are submitted, your delegate registration will be locked while our team verifies your payment. Please review before confirming.",
  submissionLockedMessage:
    "Your abstract and payment details have been submitted successfully. Our team will reach you shortly. Please keep checking your dashboard and your email, including the Spam/Junk folder.",
  delegateLockedMessage:
    "Your registration and payment details have been submitted successfully. Our team will reach you shortly. Please keep checking your dashboard and your email, including the Spam/Junk folder.",
  feesSameNote:
    "Registration fees are the same with or without an abstract.",
  delegateClosedMessage:
    "Registration without an abstract is currently closed by the Local Organising Committee.",
  delegateDeadlinePassedMessage:
    "The registration deadline for delegates without an abstract has passed. Registrations are closed.",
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

export type ParticipationTypeValue = "ABSTRACT" | "DELEGATE";

export const PARTICIPATION_TYPE_META: Record<
  ParticipationTypeValue,
  {
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  ABSTRACT: {
    label: "Submit an abstract and register",
    shortLabel: "Abstract (Oral / Poster)",
    description:
      "Prepare and submit your scientific abstract (Oral or Poster presentation) and complete your registration fees payment.",
  },
  DELEGATE: {
    label: "Register without abstract",
    shortLabel: "Delegate (No Abstract)",
    description:
      "Attend the full scientific programme, plenary talks, and conference events without submitting an abstract. Fees are the same.",
  },
};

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

export const ABSTRACT_PROGRESS_STEPS = [
  { number: 1, key: "VERIFIED", label: "Account Verified", percent: 20 },
  { number: 2, key: "ABSTRACT", label: "Abstract Submitted", percent: 40 },
  { number: 3, key: "PAYMENT", label: "Payment Details Submitted", percent: 60 },
  { number: 4, key: "UNDER_REVIEW", label: "Under Review", percent: 80 },
  { number: 5, key: "APPROVED", label: "Approved", percent: 100 },
] as const;

export const DELEGATE_PROGRESS_STEPS = [
  { number: 1, key: "VERIFIED", label: "Account Verified", percent: 25 },
  { number: 2, key: "PAYMENT", label: "Payment Details Submitted", percent: 50 },
  { number: 3, key: "UNDER_REVIEW", label: "Under Review", percent: 75 },
  { number: 4, key: "APPROVED", label: "Approved", percent: 100 },
] as const;

export const PROGRESS_STEP_DEFINITIONS = ABSTRACT_PROGRESS_STEPS;

export function getProgressStepsForType(participationType?: ParticipationTypeValue | null) {
  return participationType === "DELEGATE" ? DELEGATE_PROGRESS_STEPS : ABSTRACT_PROGRESS_STEPS;
}

export function deriveRegistrationStage(
  hasAbstract: boolean,
  paymentStatus?: string | null,
  participationType?: ParticipationTypeValue | null
): RegistrationStage {
  if (paymentStatus === "APPROVED") return "APPROVED";
  if (paymentStatus === "REJECTED") return "REJECTED";
  if (participationType === "DELEGATE") {
    if (paymentStatus === "PENDING") return "UNDER_REVIEW";
    return "NOT_SUBMITTED";
  }
  if (paymentStatus === "PENDING") {
    return hasAbstract ? "UNDER_REVIEW" : "PAYMENT_SUBMITTED";
  }
  if (hasAbstract) return "PAYMENT_PENDING";
  return "NOT_SUBMITTED";
}

export function getRegistrationProgress(
  hasAbstract: boolean,
  paymentStatus?: string | null,
  participationType?: ParticipationTypeValue | null
) {
  const effectiveType: ParticipationTypeValue =
    participationType === "DELEGATE" && !hasAbstract ? "DELEGATE" : "ABSTRACT";
  const stage = deriveRegistrationStage(hasAbstract, paymentStatus, participationType);
  const meta = STATUS_FLOW_META[stage];
  const isDelegate = participationType === "DELEGATE" && !hasAbstract;

  let percent = meta.percent;
  let statusMessage =
    "Account verified. Please submit your abstract and payment details to complete registration.";

  if (isDelegate) {
    if (stage === "APPROVED") {
      percent = 100;
      statusMessage =
        "Your registration is approved! Download your official confirmation PDF below.";
    } else if (stage === "REJECTED") {
      percent = 75;
      statusMessage =
        "Your payment verification was rejected. Please review the committee remark and resubmit your transaction details.";
    } else if (stage === "UNDER_REVIEW") {
      percent = 75;
      statusMessage = SITE_CONFIG.delegateLockedMessage;
    } else {
      percent = 25;
      statusMessage =
        "Account verified. Transfer your category fees and enter your payment transaction details below to complete registration.";
    }
  } else {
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
    } else if (!participationType) {
      statusMessage =
        "Account verified. Select whether you wish to submit an abstract or register without an abstract below.";
    }
  }

  return {
    participationType: participationType ?? null,
    effectiveType,
    stage,
    label: meta.label,
    percent,
    steps: getProgressStepsForType(isDelegate ? "DELEGATE" : "ABSTRACT"),
    statusMessage,
    isApproved: stage === "APPROVED",
    isRejected: stage === "REJECTED",
  };
}
