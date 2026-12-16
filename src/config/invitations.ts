import { SITE_CONFIG } from "@/config/site";

export const INVITATION_SEGMENTS = ["POSTER", "ORAL", "DELEGATE"] as const;
export type InvitationSegment = (typeof INVITATION_SEGMENTS)[number];

export const INVITATION_PLACEHOLDERS = [
  "{{name}}",
  "{{regId}}",
  "{{title}}",
  "{{category}}",
] as const;

export const INVITATION_CONFIG = {
  type: "INVITATION" as const,
  fromName: "GEOCON-2026 Local Organising Committee",
  replyTo: SITE_CONFIG.contactEmail,
  schedulePdfPrivateRelPath: "assets/email/GEOCON-2026_Schedule.pdf",
  schedulePdfAttachmentName: "GEOCON-2026_Schedule.pdf",
  schedulePdfMaxBytes: 10 * 1024 * 1024, // 10 MB
  customNoteMaxLength: 1000,
  subjectMaxLength: 220,
  staleSendingTimeoutMs: 5 * 60 * 1000, // 5 minutes
  rateLimitWindowMs: 24 * 60 * 60 * 1000, // 24 hours
  auditActions: {
    create: "INVITATION_CAMPAIGN_CREATED",
    createAll: "INVITATION_SEND_ALL_CREATED",
    start: "INVITATION_CAMPAIGN_STARTED",
    processBatch: "INVITATION_CAMPAIGN_BATCH_PROCESSED",
    retry: "INVITATION_CAMPAIGN_RETRIED",
    cancel: "INVITATION_CAMPAIGN_CANCELLED",
    testSend: "INVITATION_TEST_SENT",
    resendSingle: "INVITATION_RESENT_SINGLE",
  },
} as const;

export function getInvitationLimits() {
  const batchSizeRaw = Number(process.env.EMAIL_BATCH_SIZE || "10");
  const delayRaw = Number(process.env.EMAIL_BATCH_DELAY_MS || "1500");
  const dailyRaw = Number(process.env.EMAIL_DAILY_LIMIT || "400");

  return {
    batchSize: Number.isFinite(batchSizeRaw)
      ? Math.min(25, Math.max(1, Math.floor(batchSizeRaw)))
      : 10,
    batchDelayMs: Number.isFinite(delayRaw)
      ? Math.min(10000, Math.max(0, Math.floor(delayRaw)))
      : 1500,
    dailyLimit: Number.isFinite(dailyRaw)
      ? Math.min(5000, Math.max(1, Math.floor(dailyRaw)))
      : 400,
  };
}

export const INVITATION_SEGMENT_META: Record<
  InvitationSegment,
  {
    key: InvitationSegment;
    title: string;
    shortTitle: string;
    eligibilityRule: string;
    defaultSubject: string;
    emailHeading: string;
    invitationLead: string;
  }
> = {
  POSTER: {
    key: "POSTER",
    title: "Poster Presentation",
    shortTitle: "Poster",
    eligibilityRule: "Approved + Abstract Path + Mode: POSTER",
    defaultSubject:
      "GEOCON-2026: Invitation to Present Your Poster (Registration ID {{regId}})",
    emailHeading: "Invitation to Present Your Poster",
    invitationLead:
      "You are cordially invited to present your poster at GEOCON-2026, the Golden Jubilee Conference on Geosciences, organised by the Department of Marine Geology and Geophysics, CUSAT, together with its partner institutions.",
  },
  ORAL: {
    key: "ORAL",
    title: "Oral Presentation",
    shortTitle: "Oral",
    eligibilityRule: "Approved + Abstract Path + Mode: ORAL",
    defaultSubject:
      "GEOCON-2026: Invitation to Present Your Oral Paper (Registration ID {{regId}})",
    emailHeading: "Invitation to Present Your Oral Paper",
    invitationLead:
      "You are cordially invited to deliver your oral presentation at GEOCON-2026, the Golden Jubilee Conference on Geosciences, organised by the Department of Marine Geology and Geophysics, CUSAT, together with its partner institutions.",
  },
  DELEGATE: {
    key: "DELEGATE",
    title: "Attendees without Abstract",
    shortTitle: "Delegate",
    eligibilityRule: "Approved + Registered without Abstract (DELEGATE)",
    defaultSubject: "GEOCON-2026: Invitation to Attend (Registration ID {{regId}})",
    emailHeading: "Invitation to Attend GEOCON-2026",
    invitationLead:
      "You are cordially invited to attend GEOCON-2026, the Golden Jubilee Conference on Geosciences, organised by the Department of Marine Geology and Geophysics, CUSAT, together with its partner institutions.",
  },
};

export const INVITATION_EMAIL_COPY = {
  scheduleAttachedNotice:
    "The conference schedule is attached to this email as a PDF (GEOCON-2026_Schedule.pdf). Please review it.",
  oralDurationInstruction:
    "Each oral presentation is limited to a total duration of 12 minutes. Please plan your slides and delivery accordingly.",
  presenterArrivalInstruction:
    "Please check your presentation slot time in the attached schedule (GEOCON-2026_Schedule.pdf) and ensure you are present at the venue well before your scheduled time.",
  venueAssistanceInstruction:
    "Once you reach the venue, please feel free to approach our conference volunteers for any doubts or assistance. If you have any queries before the conference, please contact us at geocon.cusat@gmail.com.",
  signOffLines: [
    "Warm regards,",
    "Local Organising Committee",
    "GEOCON-2026",
    "Department of Marine Geology and Geophysics",
    "School of Marine Sciences",
    "Cochin University of Science and Technology, Kochi, Keralam - 682016",
  ],
} as const;
