import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import type Transporter from "nodemailer/lib/mailer";
import { CATEGORY_LABELS, SITE_CONFIG, type ParticipantCategory } from "@/config/site";
import { BRAND_ASSETS } from "@/config/brand";
import { INVITATION_CONFIG } from "@/config/invitations";

export interface MailDeliveryResult {
  mode: "smtp" | "dev-log";
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolveGeoconLogoPath(): string | null {
  const candidates = [
    path.join(process.cwd(), "src/assets/pdf/geocon-white-520.png"),
    path.join(process.cwd(), "public/images/brand/geocon-white-520.png"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // Try next fallback
    }
  }
  return null;
}

export function resolveInvitationFromAddress(): string {
  const configured = (process.env.SMTP_FROM || "").trim();
  const angleMatch = configured.match(/<([^>]+)>/);
  const emailAddr =
    angleMatch?.[1]?.trim() ||
    (configured.includes("@") ? configured : "") ||
    process.env.SMTP_USER?.trim() ||
    SITE_CONFIG.contactEmail;
  return `${INVITATION_CONFIG.fromName} <${emailAddr}>`;
}

export function hasSmtpCredentials(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export function resolveSmtpTransportConfig() {
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number((process.env.SMTP_PORT || "465").trim()) || 465;
  const rawSecure = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure = rawSecure ? rawSecure !== "false" : port === 465;
  return {
    host,
    port,
    secure,
    user: process.env.SMTP_USER?.trim() || "",
    pass: process.env.SMTP_PASS?.trim() || "",
  };
}

function getTransporter(pooled = false) {
  const cfg = resolveSmtpTransportConfig();
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    ...(pooled
      ? {
          pool: true,
          maxConnections: 1,
          maxMessages: 100,
        }
      : {}),
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 25000,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export function createPooledMailTransporter(): Transporter | null {
  if (!hasSmtpCredentials()) return null;
  return getTransporter(true);
}

export function wrapEmailTemplate(title: string, bodyHtml: string, customFooterNote?: string): string {
  const logoUrl = "cid:geocon-logo";
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#EAF3F6;font-family:'Open Sans',Arial,Helvetica,sans-serif;color:#1E293B;-webkit-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#EAF3F6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #D3E4EB;">
            <tr>
              <td style="background-color:#0B2A4A;padding:22px 28px;text-align:left;border-bottom:4px solid #C8962E;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding-bottom:10px;">
                      <img src="${escapeHtml(logoUrl)}" width="168" height="31" alt="${escapeHtml(BRAND_ASSETS.geocon.alt)}" style="display:block;width:168px;height:31px;max-width:100%;border:0;color:#FFFFFF;font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:18px;font-weight:800;line-height:1.2;" />
                    </td>
                  </tr>
                  <tr>
                    <td style="vertical-align:middle;">
                      <div style="font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C8962E;font-weight:700;">
                        ${escapeHtml(SITE_CONFIG.fullName)}
                      </div>
                      <div style="font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;color:#CBD5E1;margin-top:4px;">
                        ${escapeHtml(SITE_CONFIG.heroHeadline)} (${escapeHtml(SITE_CONFIG.jubileeYearsSpan)})
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 16px;font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:20px;color:#0B2A4A;line-height:1.3;">${escapeHtml(title)}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:#F3F8FA;padding:20px 28px;border-top:1px solid #D3E4EB;font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:12px;color:#475569;line-height:1.6;">
                <strong style="color:#0B2A4A;">Department of Marine Geology and Geophysics</strong><br/>
                School of Marine Sciences, Cochin University of Science and Technology (CUSAT)<br/>
                Kochi, Keralam &ndash; 682016<br/>
                Email: <a href="mailto:${escapeHtml(SITE_CONFIG.contactEmail)}" style="color:#0F7F8C;text-decoration:none;">${escapeHtml(SITE_CONFIG.contactEmail)}</a>
                &nbsp;&middot;&nbsp;
                Web: <a href="${escapeHtml(SITE_CONFIG.websiteUrl)}" style="color:#0F7F8C;text-decoration:none;">${escapeHtml(SITE_CONFIG.websiteDisplay)}</a>
                ${
                  customFooterNote
                    ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid #D3E4EB;font-size:11px;color:#64748B;">${escapeHtml(customFooterNote)}</div>`
                    : ""
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendMail(options: {
  to: string;
  subject: string;
  title: string;
  bodyHtml: string;
  textFallback: string;
  customFooterNote?: string;
}): Promise<MailDeliveryResult> {
  const from = (process.env.SMTP_FROM || SITE_CONFIG.smtpFromDefault).trim();
  const html = wrapEmailTemplate(options.title, options.bodyHtml, options.customFooterNote);

  if (!hasSmtpCredentials()) {
    const isLocalHost =
      process.env.NODE_ENV !== "production" ||
      (process.env.NEXT_PUBLIC_APP_URL || "").includes("localhost");
    if (!isLocalHost) {
      throw new Error("SMTP credentials are not configured in production environment.");
    }
    console.warn(
      `[${SITE_CONFIG.shortName}] SMTP_USER / SMTP_PASS are empty in .env — no email was sent over SMTP. Printing OTP to local console instead.`
    );
    console.info(
      `\n[${SITE_CONFIG.shortName} DEV EMAIL LOG]\nTo: ${options.to}\nSubject: ${options.subject}\n${options.textFallback}\n`
    );
    return { mode: "dev-log" };
  }

  const logoPath = resolveGeoconLogoPath();
  const attachments = logoPath
    ? [
        {
          filename: "geocon-logo.png",
          path: logoPath,
          cid: "geocon-logo",
        },
      ]
    : [];

  const transporter = getTransporter();
  await transporter.sendMail({
    from,
    replyTo: SITE_CONFIG.contactEmail,
    to: options.to,
    subject: options.subject,
    text: options.textFallback,
    html,
    attachments,
  });
  return { mode: "smtp" };
}

let cachedLogoBuffer: Buffer | null | undefined;
function getCachedGeoconLogoBuffer(): Buffer | null {
  if (cachedLogoBuffer !== undefined) return cachedLogoBuffer;
  const logoPath = resolveGeoconLogoPath();
  if (!logoPath) {
    cachedLogoBuffer = null;
    return null;
  }
  try {
    cachedLogoBuffer = fs.readFileSync(logoPath);
  } catch {
    cachedLogoBuffer = null;
  }
  return cachedLogoBuffer;
}

export async function sendInvitationMail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachment: {
    filename: string;
    content: Buffer;
    contentType: "application/pdf";
  };
  transporter?: Transporter | null;
}): Promise<MailDeliveryResult> {
  const from = resolveInvitationFromAddress();

  if (!hasSmtpCredentials()) {
    const isLocalHost =
      process.env.NODE_ENV !== "production" ||
      (process.env.NEXT_PUBLIC_APP_URL || "").includes("localhost");
    if (!isLocalHost) {
      throw new Error("SMTP credentials are not configured in production environment.");
    }
    console.info(
      `\n[${SITE_CONFIG.shortName} DEV INVITATION EMAIL LOG]\nTo: ${options.to}\nFrom: ${from}\nReply-To: ${INVITATION_CONFIG.replyTo}\nAttachment: ${options.attachment.filename} (${options.attachment.content.length} bytes)\nSubject: ${options.subject}\n${options.text}\n`
    );
    return { mode: "dev-log" };
  }

  const logoBuffer = getCachedGeoconLogoBuffer();
  const attachments: Array<{
    filename: string;
    cid?: string;
    content: Buffer;
    contentType?: string;
  }> = [
    {
      filename: options.attachment.filename,
      content: options.attachment.content,
      contentType: options.attachment.contentType,
    },
  ];
  if (logoBuffer) {
    attachments.unshift({
      filename: "geocon-logo.png",
      content: logoBuffer,
      contentType: "image/png",
      cid: "geocon-logo",
    });
  }

  const mailer = options.transporter || getTransporter(false);
  await mailer.sendMail({
    from,
    replyTo: INVITATION_CONFIG.replyTo,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments,
  });
  return { mode: "smtp" };
}

export async function sendOtpEmail(
  to: string,
  name: string,
  otp: string,
  purpose: "SIGNUP_VERIFY" | "PASSWORD_RESET" | "VERIFY_EMAIL" | "RESET_PASSWORD"
): Promise<MailDeliveryResult> {
  const isReset = purpose === "RESET_PASSWORD" || purpose === "PASSWORD_RESET";
  const subject = isReset
    ? `Reset your ${SITE_CONFIG.shortName} password`
    : `${SITE_CONFIG.shortName} — Verify Your Email Address`;
  const title = isReset
    ? `Reset Your ${SITE_CONFIG.shortName} Password`
    : `Verify Your ${SITE_CONFIG.shortName} Account`;

  const bodyHtml = `
    <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
    <p style="margin:0 0 18px;line-height:1.6;">
      ${
        isReset
          ? `Use the 6-digit verification code below to reset your ${escapeHtml(SITE_CONFIG.shortName)} portal password. This code expires in <strong>10 minutes</strong>.`
          : `Thank you for registering for ${escapeHtml(SITE_CONFIG.shortName)}. Please enter the 6-digit OTP below to verify your email address and activate your account.`
      }
    </p>
    <div style="margin:24px 0;padding:18px;background:#EAF3F6;border:1px solid #0F7F8C;border-radius:12px;text-align:center;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:#0F7F8C;font-weight:700;">
        Verification Code (Valid 10 Minutes)
      </div>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#0B2A4A;margin-top:8px;">
        ${escapeHtml(otp)}
      </div>
    </div>
    <p style="margin:0 0 12px;font-size:13px;color:#64748B;line-height:1.6;">
      ${
        isReset
          ? "If you did not request this password reset, ignore this email — your password will remain unchanged. Do not share this code with anyone; you have up to 5 verification attempts."
          : "For security, do not share this OTP with anyone. You have up to 5 verification attempts before a new code is required."
      }
    </p>
    <p style="margin:0;padding:10px 12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;font-size:12px;color:#78350F;line-height:1.5;">
      ${escapeHtml(SITE_CONFIG.spamNotice)}
    </p>
  `;

  return sendMail({
    to,
    subject,
    title,
    bodyHtml,
    textFallback: isReset
      ? `Dear ${name},\n\nUse this 6-digit code to reset your ${SITE_CONFIG.shortName} password: ${otp}\nValid for 10 minutes (max 5 attempts).\n\nIf you did not request this, ignore this email.\n\n${SITE_CONFIG.spamNotice}\n`
      : `Dear ${name},\n\nYour ${SITE_CONFIG.shortName} verification code is: ${otp}\nValid for 10 minutes.\n\n${SITE_CONFIG.spamNotice}\n`,
  });
}

export interface SubmissionReceivedEmailPayload {
  to: string;
  name: string;
  regId: string;
  participationType?: "ABSTRACT" | "DELEGATE";
  abstractTitle?: string;
  focalTheme?: string | null;
  authorsLine?: string;
  affiliationsLines?: string[];
  keywords?: string[];
  mode?: string;
  category: string;
  amount: number;
  transactionId: string;
  submittedAt: Date;
}

export async function sendSubmissionReceivedEmail(
  payload: SubmissionReceivedEmailPayload
): Promise<void> {
  const dashboardUrl = `${SITE_CONFIG.siteUrl}${SITE_CONFIG.dashboardPath}`;
  const categoryLabel =
    CATEGORY_LABELS[payload.category as ParticipantCategory] || payload.category;
  const isDelegate = payload.participationType === "DELEGATE" || !payload.abstractTitle;
  const modeLabel = payload.mode === "POSTER" ? "Poster" : "Oral";

  const istFormatted = `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(payload.submittedAt)} IST`;

  const subject = isDelegate
    ? `${SITE_CONFIG.shortName}: Registration & Payment Received – Registration ID ${payload.regId}`
    : `${SITE_CONFIG.shortName}: Submission Received – Registration ID ${payload.regId}`;

  const introMessage = isDelegate
    ? SITE_CONFIG.delegateLockedMessage
    : SITE_CONFIG.submissionLockedMessage;

  const nextStepsText = isDelegate
    ? "Your payment details will be verified by the Local Organising Committee. You will receive another email once a decision is made. You can also track your status anytime from your dashboard."
    : "Your payment will be verified and your abstract reviewed by the Technical Committee. You will receive another email once a decision is made. You can also track your status anytime from your dashboard.";

  const abstractRowsHtml = isDelegate
    ? `<tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Participation Type</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">Delegate Registration (No Abstract)</td>
      </tr>`
    : `<tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Participation Type</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">Abstract &amp; Registration</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Abstract Title</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(payload.abstractTitle || "")}</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Focal Theme</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(payload.focalTheme || "nil")}</td>
      </tr>
      ${
        payload.authorsLine
          ? `<tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Authors</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(payload.authorsLine)}</td>
      </tr>`
          : ""
      }
      ${
        payload.keywords && payload.keywords.length > 0
          ? `<tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Keywords</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(payload.keywords.join(", "))}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Presentation Mode</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(modeLabel)}</td>
      </tr>`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      Dear ${escapeHtml(payload.name)},
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      ${
        isDelegate
          ? `We have received your registration and payment details for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong> (${escapeHtml(SITE_CONFIG.fullName)}).`
          : `Thank you for registering for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong>, the ${escapeHtml(SITE_CONFIG.fullName)}, organised by the ${escapeHtml(SITE_CONFIG.organiserLines.department)}, ${escapeHtml(SITE_CONFIG.organiserLines.university)}.`
      }
    </p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#1E293B;">
      ${escapeHtml(introMessage)}
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3F8FA;border:1px solid #D3E4EB;border-radius:10px;border-collapse:separate;margin-bottom:22px;">
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;width:38%;">Registration ID</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0F7F8C;">${escapeHtml(payload.regId)}</td>
      </tr>
      ${abstractRowsHtml}
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Category &amp; Amount Paid</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(categoryLabel)} &mdash; INR ${payload.amount}/-</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Transaction ID</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-family:monospace;color:#0B2A4A;">${escapeHtml(payload.transactionId)}</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;font-size:13px;font-weight:700;color:#0B2A4A;">Submitted On</td>
        <td style="padding:11px 14px;font-size:13px;color:#1E293B;">${escapeHtml(istFormatted)}</td>
      </tr>
    </table>

    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#1E293B;">
      <strong>Next steps:</strong> ${escapeHtml(nextStepsText)}
    </p>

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
      For any queries, contact <a href="mailto:${escapeHtml(SITE_CONFIG.contactEmail)}" style="color:#0F7F8C;font-weight:600;text-decoration:none;">${escapeHtml(SITE_CONFIG.contactEmail)}</a> or visit <a href="${escapeHtml(SITE_CONFIG.websiteUrl)}" style="color:#0F7F8C;font-weight:600;text-decoration:none;">${escapeHtml(SITE_CONFIG.websiteDisplay)}</a>.
    </p>

    <p style="margin:0;font-size:13px;line-height:1.65;color:#1E293B;">
      Warm regards,<br/>
      <strong>Local Organising Committee, ${escapeHtml(SITE_CONFIG.shortName)}</strong><br/>
      ${escapeHtml(SITE_CONFIG.address)}
    </p>
  `;

  const textFallback = [
    `Dear ${payload.name},`,
    "",
    isDelegate
      ? `We have received your registration and payment details for ${SITE_CONFIG.shortName} (${SITE_CONFIG.fullName}).`
      : `Thank you for registering for ${SITE_CONFIG.shortName}, the ${SITE_CONFIG.fullName}, organised by the ${SITE_CONFIG.organiserLines.department}, ${SITE_CONFIG.organiserLines.university}.`,
    "",
    introMessage,
    "",
    `Registration ID: ${payload.regId}`,
    `Participation Type: ${isDelegate ? "Delegate Registration (No Abstract)" : "Abstract & Registration"}`,
    ...(isDelegate
      ? []
      : [
          `Abstract Title: ${payload.abstractTitle || ""}`,
          `Focal Theme: ${payload.focalTheme || "nil"}`,
          ...(payload.authorsLine ? [`Authors: ${payload.authorsLine}`] : []),
          ...(payload.affiliationsLines && payload.affiliationsLines.length > 0
            ? [`Affiliations: ${payload.affiliationsLines.join("; ")}`]
            : []),
          ...(payload.keywords && payload.keywords.length > 0
            ? [`Keywords: ${payload.keywords.join(", ")}`]
            : []),
          `Presentation Mode: ${modeLabel}`,
        ]),
    `Category & Amount Paid: ${categoryLabel} — INR ${payload.amount}/-`,
    `Transaction ID: ${payload.transactionId}`,
    `Submitted On: ${istFormatted}`,
    "",
    `Next steps: ${nextStepsText}`,
    `Track your status: ${dashboardUrl}`,
    "",
    `For any queries, contact ${SITE_CONFIG.contactEmail} | ${SITE_CONFIG.websiteDisplay}`,
    "",
    "Warm regards,",
    `Local Organising Committee, ${SITE_CONFIG.shortName}`,
    SITE_CONFIG.address,
    "",
    "This is an automated message. Please do not reply directly to this email.",
  ].join("\n");

  await sendMail({
    to: payload.to,
    subject,
    title: isDelegate ? "Registration & Payment Received" : "Submission Received",
    bodyHtml,
    textFallback,
    customFooterNote: `${SITE_CONFIG.spamNotice} This is an automated message.`,
  });
}

export async function sendPaymentReviewEmail(
  to: string,
  name: string,
  status: "APPROVED" | "REJECTED",
  registrationCode: string | null,
  remark?: string | null,
  participationType?: "ABSTRACT" | "DELEGATE" | null
): Promise<void> {
  const isApproved = status === "APPROVED";
  const isDelegate = participationType === "DELEGATE";
  const subject = isApproved
    ? `${SITE_CONFIG.shortName} — Registration Approved`
    : `${SITE_CONFIG.shortName} — Action Required: Payment Verification Issue`;

  const bodyHtml = isApproved
    ? `
      <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px;line-height:1.6;">
        ${
          isDelegate
            ? `Congratulations! Your delegate registration and payment for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong> have been <strong style="color:#15803D;">APPROVED</strong>.`
            : `Congratulations! Your registration and payment for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong> have been <strong style="color:#15803D;">APPROVED</strong>.`
        }
      </p>
      <div style="margin:18px 0;padding:16px 20px;background:#ECFDF5;border:1px solid #16A34A;border-radius:12px;">
        <div style="font-size:12px;text-transform:uppercase;color:#15803D;font-weight:700;">Confirmed Registration ID</div>
        <div style="font-size:22px;font-weight:800;color:#0B2A4A;margin-top:4px;">${escapeHtml(registrationCode || "GEOCON26")}</div>
      </div>
      ${
        remark
          ? `<p style="margin:0 0 14px;font-size:14px;"><strong>Admin Note:</strong> ${escapeHtml(remark)}</p>`
          : ""
      }
      <p style="margin:0;line-height:1.6;font-size:14px;">
        Please sign in to your ${escapeHtml(SITE_CONFIG.shortName)} dashboard to download your official Registration Confirmation PDF.
      </p>
    `
    : `
      <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px;line-height:1.6;">
        Your recent payment submission for <strong>${escapeHtml(SITE_CONFIG.shortName)}</strong> could not be verified and has been marked as <strong style="color:#B91C1C;">REJECTED</strong>.
      </p>
      <div style="margin:18px 0;padding:16px 20px;background:#FEF2F2;border:1px solid #EF4444;border-radius:12px;">
        <div style="font-size:12px;text-transform:uppercase;color:#B91C1C;font-weight:700;">Committee Remark</div>
        <div style="font-size:14px;color:#7F1D1D;margin-top:6px;">${escapeHtml(remark || "Please verify your transaction details and resubmit.")}</div>
      </div>
      <p style="margin:0;line-height:1.6;font-size:14px;">
        You can log in to your dashboard immediately to edit and resubmit your payment details.
      </p>
    `;

  await sendMail({
    to,
    subject,
    title: isApproved ? "Registration Approved" : "Payment Verification Update",
    bodyHtml,
    textFallback: isApproved
      ? `Dear ${name},\n\nYour ${SITE_CONFIG.shortName} ${isDelegate ? "delegate registration" : "registration"} is APPROVED. Registration ID: ${registrationCode}.\n\n${SITE_CONFIG.spamNotice}`
      : `Dear ${name},\n\nYour payment submission was REJECTED. Remark: ${remark || "Please edit and resubmit."}\n\n${SITE_CONFIG.spamNotice}`,
    customFooterNote: SITE_CONFIG.spamNotice,
  });
}
