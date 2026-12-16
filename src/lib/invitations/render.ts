import {
  INVITATION_EMAIL_COPY,
  INVITATION_SEGMENT_META,
  type InvitationSegment,
} from "@/config/invitations";
import { POSTER_SPEC } from "@/config/poster";
import { CATEGORY_LABELS, SITE_CONFIG, type ParticipantCategory } from "@/config/site";
import { escapeHtml, wrapEmailTemplate } from "@/lib/email";
import type { ImportantDatesConfig } from "@/lib/settings";

export interface InvitationRecipientData {
  name: string;
  regId: string;
  category: string;
  abstractTitle?: string | null;
}

export interface RenderedInvitationEmail {
  subject: string;
  html: string;
  text: string;
  warnings: string[];
}

function isConfiguredValue(val?: string | null): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (/^(tbd|tba|n\/a|pending|none|placeholder)$/i.test(trimmed)) return false;
  if (/\{\{|\}\}/.test(trimmed)) return false;
  return true;
}

export function resolveConferenceDatesAndVenue(importantDates?: Partial<ImportantDatesConfig>): {
  conferenceDates: string | null;
  venueDisplay: string | null;
  warnings: string[];
} {
  const warnings: string[] = [];
  const rawDates = importantDates?.conferenceDates;
  const rawVenueName = importantDates?.venueName;
  const rawVenueAddress = importantDates?.venueAddress;

  const conferenceDates = isConfiguredValue(rawDates) ? rawDates.trim() : null;
  const venueParts = [rawVenueName, rawVenueAddress].filter(isConfiguredValue).map((s) => s.trim());
  const venueDisplay = venueParts.length > 0 ? venueParts.join(", ") : null;

  if (!conferenceDates) {
    warnings.push("Conference dates are not configured in Settings; omitted from email.");
  }
  if (!venueDisplay) {
    warnings.push("Conference venue is not configured in Settings; omitted from email.");
  }

  return { conferenceDates, venueDisplay, warnings };
}

export function substituteInvitationPlaceholders(
  template: string,
  data: {
    name: string;
    regId: string;
    title: string;
    category: string;
  }
): string {
  return template
    .replace(/\{\{name\}\}/g, data.name)
    .replace(/\{\{regId\}\}/g, data.regId)
    .replace(/\{\{title\}\}/g, data.title)
    .replace(/\{\{category\}\}/g, data.category);
}

export function sanitizeEmailSubject(rawSubject: string, fallbackSubject: string): string {
  const singleLine = rawSubject
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  const clean = singleLine || fallbackSubject;
  return clean.slice(0, 220);
}

export function renderInvitationEmail(params: {
  segment: InvitationSegment;
  recipient: InvitationRecipientData;
  subjectTemplate?: string | null;
  customNote?: string | null;
  importantDates?: Partial<ImportantDatesConfig>;
  isTest?: boolean;
}): RenderedInvitationEmail {
  const meta = INVITATION_SEGMENT_META[params.segment];
  const categoryLabel =
    CATEGORY_LABELS[params.recipient.category as ParticipantCategory] ||
    params.recipient.category;
  const abstractTitle =
    params.segment === "DELEGATE" ? "" : (params.recipient.abstractTitle || "").trim();

  const placeholderData = {
    name: params.recipient.name.trim(),
    regId: params.recipient.regId.trim(),
    title: abstractTitle,
    category: categoryLabel,
  };

  const rawSubject = params.subjectTemplate?.trim() || meta.defaultSubject;
  const substitutedSubject = substituteInvitationPlaceholders(rawSubject, placeholderData);
  const baseSubject = sanitizeEmailSubject(
    substitutedSubject,
    substituteInvitationPlaceholders(meta.defaultSubject, placeholderData)
  );
  const subject = params.isTest ? `[TEST] ${baseSubject}` : baseSubject;

  const { conferenceDates, venueDisplay, warnings } = resolveConferenceDatesAndVenue(
    params.importantDates
  );

  const dashboardUrl = `${SITE_CONFIG.siteUrl}${SITE_CONFIG.dashboardPath}`;
  const posterTemplateUrl = `${SITE_CONFIG.siteUrl}${POSTER_SPEC.downloadUrl}`;

  // Summary table rows (segment-specific)
  const summaryRowsHtml: string[] = [
    `<tr>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;width:36%;">Registration ID</td>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0F7F8C;">${escapeHtml(placeholderData.regId)}</td>
    </tr>`,
    `<tr>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Participant Name</td>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(placeholderData.name)}</td>
    </tr>`,
    `<tr>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Category</td>
      <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(categoryLabel)}</td>
    </tr>`,
  ];

  const summaryRowsText: string[] = [
    `Registration ID: ${placeholderData.regId}`,
    `Name: ${placeholderData.name}`,
    `Category: ${categoryLabel}`,
  ];

  if (params.segment === "POSTER" || params.segment === "ORAL") {
    const modeLabel = params.segment === "POSTER" ? "Poster Presentation" : "Oral Presentation";
    summaryRowsHtml.push(
      `<tr>
        <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Abstract Title</td>
        <td style="padding:10px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(abstractTitle || "Submitted Abstract")}</td>
      </tr>`,
      `<tr>
        <td style="padding:10px 14px;${conferenceDates || venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;font-weight:700;color:#0B2A4A;">Presentation Mode</td>
        <td style="padding:10px 14px;${conferenceDates || venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;font-weight:700;color:#0B2A4A;">${escapeHtml(modeLabel)}</td>
      </tr>`
    );
    summaryRowsText.push(
      `Abstract Title: ${abstractTitle || "Submitted Abstract"}`,
      `Presentation Mode: ${modeLabel}`
    );
  } else {
    summaryRowsHtml.push(
      `<tr>
        <td style="padding:10px 14px;${conferenceDates || venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;font-weight:700;color:#0B2A4A;">Participation</td>
        <td style="padding:10px 14px;${conferenceDates || venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;font-weight:700;color:#0B2A4A;">Delegate Attendee (Without Abstract)</td>
      </tr>`
    );
    summaryRowsText.push("Participation: Delegate Attendee (Without Abstract)");
  }

  if (conferenceDates) {
    summaryRowsHtml.push(
      `<tr>
        <td style="padding:10px 14px;${venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;font-weight:700;color:#0B2A4A;">Conference Dates</td>
        <td style="padding:10px 14px;${venueDisplay ? "border-bottom:1px solid #D3E4EB;" : ""}font-size:13px;color:#1E293B;">${escapeHtml(conferenceDates)}</td>
      </tr>`
    );
    summaryRowsText.push(`Conference Dates: ${conferenceDates}`);
  }

  if (venueDisplay) {
    summaryRowsHtml.push(
      `<tr>
        <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#0B2A4A;">Venue</td>
        <td style="padding:10px 14px;font-size:13px;color:#1E293B;">${escapeHtml(venueDisplay)}</td>
      </tr>`
    );
    summaryRowsText.push(`Venue: ${venueDisplay}`);
  }

  const posterInstructionsHtml =
    params.segment === "POSTER"
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;margin:0 0 18px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#78350F;">
              <strong style="color:#0B2A4A;display:block;margin-bottom:4px;">Poster Preparation Reminder</strong>
              Use the below template for poster presentation.
              <div style="margin-top:8px;">
                <a href="${escapeHtml(posterTemplateUrl)}" style="color:#0F7F8C;font-weight:700;text-decoration:underline;">Download Official Poster Template (${escapeHtml(POSTER_SPEC.fileFormatLabel)}, ${escapeHtml(POSTER_SPEC.fileSizeLabel)})</a>
              </div>
            </td>
          </tr>
        </table>`
      : "";

  const posterInstructionsText =
    params.segment === "POSTER"
      ? [
          "",
          "Poster Preparation Reminder:",
          "Use the below template for poster presentation.",
          `Download Official Poster Template: ${posterTemplateUrl}`,
        ].join("\n")
      : "";

  const oralInstructionsHtml =
    params.segment === "ORAL"
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;margin:0 0 18px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#78350F;">
              <strong style="color:#0B2A4A;display:block;margin-bottom:4px;">Oral Presentation Guidelines</strong>
              ${escapeHtml(INVITATION_EMAIL_COPY.oralDurationInstruction)}
            </td>
          </tr>
        </table>`
      : "";

  const oralInstructionsText =
    params.segment === "ORAL"
      ? [
          "",
          "Oral Presentation Guidelines:",
          INVITATION_EMAIL_COPY.oralDurationInstruction,
        ].join("\n")
      : "";

  const arrivalAndSupportLines =
    params.segment === "DELEGATE"
      ? [INVITATION_EMAIL_COPY.venueAssistanceInstruction]
      : [
          INVITATION_EMAIL_COPY.presenterArrivalInstruction,
          INVITATION_EMAIL_COPY.venueAssistanceInstruction,
        ];

  const arrivalAndSupportHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EAF3F6;border:1px solid #D3E4EB;border-radius:10px;margin:0 0 18px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#1E293B;">
          <strong style="color:#0B2A4A;display:block;margin-bottom:4px;">Arrival &amp; Venue Assistance</strong>
          ${arrivalAndSupportLines.map((line) => escapeHtml(line)).join("<br/>")}
        </td>
      </tr>
    </table>`;

  const arrivalAndSupportText = [
    "",
    "Arrival & Venue Assistance:",
    ...arrivalAndSupportLines,
  ].join("\n");

  const additionalNoteHtml = "";

  const additionalNoteText = "";

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      Dear ${escapeHtml(placeholderData.name)},
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      Thank you for registering for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong>. We are pleased to confirm that your registration and payment have been verified and <strong style="color:#15803D;">APPROVED</strong>.
    </p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#1E293B;">
      ${escapeHtml(meta.invitationLead)}
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3F8FA;border:1px solid #D3E4EB;border-radius:10px;border-collapse:separate;margin-bottom:18px;">
      ${summaryRowsHtml.join("")}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;margin:0 0 18px;">
      <tr>
        <td style="padding:12px 16px;font-size:13px;line-height:1.6;color:#166534;">
          <strong>Conference Schedule Attached:</strong> ${escapeHtml(INVITATION_EMAIL_COPY.scheduleAttachedNotice)}
        </td>
      </tr>
    </table>

    ${posterInstructionsHtml}
    ${oralInstructionsHtml}
    ${arrivalAndSupportHtml}
    ${additionalNoteHtml}

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;">
      <tr>
        <td align="center" style="border-radius:999px;background-color:#C8962E;">
          <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 26px;font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;color:#0B2A4A;text-decoration:none;border-radius:999px;">
            View My Dashboard
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#475569;">
      For any queries, please reply to <a href="mailto:${escapeHtml(SITE_CONFIG.contactEmail)}" style="color:#0F7F8C;font-weight:600;text-decoration:none;">${escapeHtml(SITE_CONFIG.contactEmail)}</a> or visit <a href="${escapeHtml(SITE_CONFIG.websiteUrl)}" style="color:#0F7F8C;font-weight:600;text-decoration:none;">${escapeHtml(SITE_CONFIG.websiteDisplay)}</a>.
    </p>

    <p style="margin:0;font-size:13px;line-height:1.65;color:#1E293B;">
      Warm regards,<br/>
      <strong>Local Organising Committee</strong><br/>
      ${escapeHtml(SITE_CONFIG.shortName)}<br/>
      ${escapeHtml(INVITATION_EMAIL_COPY.signOffLines[3])}<br/>
      ${escapeHtml(INVITATION_EMAIL_COPY.signOffLines[4])}<br/>
      ${escapeHtml(INVITATION_EMAIL_COPY.signOffLines[5])}
    </p>
  `;

  const html = wrapEmailTemplate(
    meta.emailHeading,
    bodyHtml,
    SITE_CONFIG.spamNotice
  );

  const text = [
    `Dear ${placeholderData.name},`,
    "",
    `Thank you for registering for ${SITE_CONFIG.shortName}. We confirm that your registration and payment have been verified and APPROVED.`,
    "",
    meta.invitationLead,
    "",
    ...summaryRowsText,
    "",
    INVITATION_EMAIL_COPY.scheduleAttachedNotice,
    posterInstructionsText,
    oralInstructionsText,
    arrivalAndSupportText,
    additionalNoteText,
    `View My Dashboard: ${dashboardUrl}`,
    `Queries: ${SITE_CONFIG.contactEmail} | ${SITE_CONFIG.websiteUrl}`,
    "",
    ...INVITATION_EMAIL_COPY.signOffLines,
    "",
    SITE_CONFIG.spamNotice,
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    subject,
    html,
    text,
    warnings,
  };
}
