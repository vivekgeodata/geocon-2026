import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "./prisma";
import {
  SITE_CONFIG,
  type FeesConfig,
  type ImportantDatesConfig,
} from "@/config/site";

export type { FeesConfig, ImportantDatesConfig };

export interface ParsedSiteSettings {
  qrImageUrl: string;
  fees: FeesConfig;
  deadline: string; // Abstract deadline ISO
  registrationOpen: boolean;
  registrationDeadline: string | null; // Delegate deadline ISO (optional)
  importantDates: ImportantDatesConfig;
}

export const DEFAULT_FEES: FeesConfig = SITE_CONFIG.defaultFees;
export const DEFAULT_IMPORTANT_DATES: ImportantDatesConfig =
  SITE_CONFIG.defaultImportantDates;

export async function getSiteSettings(): Promise<ParsedSiteSettings> {
  noStore();
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: "default" } });
    if (!row) {
      return {
        qrImageUrl: SITE_CONFIG.qrImagePath,
        fees: DEFAULT_FEES,
        deadline: SITE_CONFIG.defaultDeadlineIso,
        registrationOpen: true,
        registrationDeadline: null,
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
      qrImageUrl: SITE_CONFIG.qrImagePath,
      fees,
      deadline: row.deadline.toISOString(),
      registrationOpen: row.registrationOpen,
      registrationDeadline: row.registrationDeadline
        ? row.registrationDeadline.toISOString()
        : null,
      importantDates,
    };
  } catch {
    return {
      qrImageUrl: SITE_CONFIG.qrImagePath,
      fees: DEFAULT_FEES,
      deadline: SITE_CONFIG.defaultDeadlineIso,
      registrationOpen: true,
      registrationDeadline: null,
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

export function getDelegateRegistrationAvailability(settings: ParsedSiteSettings): {
  open: boolean;
  reason?: string;
} {
  if (!settings.registrationOpen) {
    return { open: false, reason: SITE_CONFIG.delegateClosedMessage };
  }
  if (settings.registrationDeadline && isDeadlinePassed(settings.registrationDeadline)) {
    return { open: false, reason: SITE_CONFIG.delegateDeadlinePassedMessage };
  }
  return { open: true };
}
