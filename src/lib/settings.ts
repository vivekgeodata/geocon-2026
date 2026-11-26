import { prisma } from "./prisma";
import { CONFERENCE_INFO } from "@/data/conference";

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

export interface ParsedSiteSettings {
  qrImageUrl: string;
  fees: FeesConfig;
  deadline: string; // ISO
  importantDates: ImportantDatesConfig;
}

export const DEFAULT_FEES: FeesConfig = {
  FACULTY_SCIENTIST: 2000,
  POST_DOC: 1500,
  RESEARCH_SCHOLAR: 1000,
  STUDENT: 500,
};

export const DEFAULT_IMPORTANT_DATES: ImportantDatesConfig = {
  abstractDeadlineLabel: "5 December 2026",
  acceptanceNotification: "15 December 2026 (Tentative)",
  registrationDeadline: "22 December 2026 (Tentative)",
  conferenceDates: "To be announced (January 2027)",
  venueName: "School of Marine Sciences, Lakeside Campus, CUSAT",
  venueAddress: CONFERENCE_INFO.address,
  paymentInstructions:
    "Pay using the QR code, then enter your transaction details below. Your registration will be verified by the organising committee.",
};

export async function getSiteSettings(): Promise<ParsedSiteSettings> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: "default" } });
    if (!row) {
      return {
        qrImageUrl: "/payment-qr.png",
        fees: DEFAULT_FEES,
        deadline: CONFERENCE_INFO.defaultDeadlineIso,
        importantDates: DEFAULT_IMPORTANT_DATES,
      };
    }

    let fees = DEFAULT_FEES;
    try {
      fees = { ...DEFAULT_FEES, ...JSON.parse(row.fees) };
    } catch {
      fees = DEFAULT_FEES;
    }

    let importantDates = DEFAULT_IMPORTANT_DATES;
    try {
      importantDates = { ...DEFAULT_IMPORTANT_DATES, ...JSON.parse(row.importantDates) };
    } catch {
      importantDates = DEFAULT_IMPORTANT_DATES;
    }

    return {
      qrImageUrl: row.qrImageUrl || "/payment-qr.png",
      fees,
      deadline: row.deadline.toISOString(),
      importantDates,
    };
  } catch {
    return {
      qrImageUrl: "/payment-qr.png",
      fees: DEFAULT_FEES,
      deadline: CONFERENCE_INFO.defaultDeadlineIso,
      importantDates: DEFAULT_IMPORTANT_DATES,
    };
  }
}

export function getFeeForCategory(category: string, fees: FeesConfig): number {
  switch (category) {
    case "FACULTY_SCIENTIST":
      return fees.FACULTY_SCIENTIST;
    case "POST_DOC":
      return fees.POST_DOC;
    case "RESEARCH_SCHOLAR":
      return fees.RESEARCH_SCHOLAR;
    case "STUDENT":
      return fees.STUDENT;
    default:
      return fees.FACULTY_SCIENTIST;
  }
}

export function isDeadlinePassed(deadlineIso: string): boolean {
  const ts = Date.parse(deadlineIso);
  if (Number.isNaN(ts)) return false;
  return Date.now() > ts;
}
