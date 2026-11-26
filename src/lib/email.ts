import nodemailer from "nodemailer";
import { CATEGORY_LABELS } from "@/data/conference";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hasSmtpCredentials(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const secure = (process.env.SMTP_SECURE ?? "true").toLowerCase() !== "false";

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function wrapEmailTemplate(title: string, bodyHtml: string, customFooterNote?: string): string {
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
              <td style="background-color:#0B2A4A;padding:26px 28px;text-align:left;border-bottom:4px solid #C8962E;">
                <div style="font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C8962E;font-weight:700;">
                  Golden Jubilee Conference on Geosciences
                </div>
                <div style="font-family:'Montserrat',Arial,Helvetica,sans-serif;font-size:28px;font-weight:800;color:#FFFFFF;margin-top:6px;line-height:1.2;">
                  GEOCON<span style="color:#C8962E;">-2026</span>
                </div>
                <div style="font-family:'Open Sans',Arial,Helvetica,sans-serif;font-size:13px;color:#CBD5E1;margin-top:4px;">
                  50 Years of Marine Geology at CUSAT (1976&ndash;2026)
                </div>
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
                School of Marine Sciences | CUSAT-NCPOR Centre for Polar Sciences<br/>
                Cochin University of Science and Technology (CUSAT), Kochi, Keralam &ndash; 682016<br/>
                Email: <a href="mailto:geocon.cusat@gmail.com" style="color:#0F7F8C;text-decoration:none;">geocon.cusat@gmail.com</a>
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

export async function sendMail(options: {
  to: string;
  subject: string;
  title: string;
  bodyHtml: string;
  textFallback: string;
  replyTo?: string;
  customFooterNote?: string;
}): Promise<void> {
  const from = process.env.SMTP_FROM || "GEOCON-2026 Secretariat <geocon.cusat@gmail.com>";
  const html = wrapEmailTemplate(options.title, options.bodyHtml, options.customFooterNote);

  if (!hasSmtpCredentials()) {
    const isLocalHost =
      process.env.NODE_ENV !== "production" ||
      (process.env.NEXT_PUBLIC_APP_URL || "").includes("localhost");
    if (!isLocalHost) {
      throw new Error("SMTP credentials are not configured in production environment.");
    }
    console.info(
      `\n[GEOCON-2026 DEV EMAIL LOG]\nTo: ${options.to}\nSubject: ${options.subject}\n${options.textFallback}\n`
    );
    return;
  }

  const transporter = getTransporter();
  await transporter.sendMail({
    from,
    to: options.to,
    replyTo: options.replyTo,
    subject: options.subject,
    text: options.textFallback,
    html,
  });
}

export async function sendOtpEmail(
  to: string,
  name: string,
  otp: string,
  purpose: "VERIFY_EMAIL" | "RESET_PASSWORD"
): Promise<void> {
  const isReset = purpose === "RESET_PASSWORD";
  const subject = isReset
    ? "GEOCON-2026 — Password Reset OTP"
    : "GEOCON-2026 — Verify Your Email Address";
  const title = isReset ? "Password Reset Verification" : "Verify Your GEOCON-2026 Account";

  const bodyHtml = `
    <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
    <p style="margin:0 0 18px;line-height:1.6;">
      ${
        isReset
          ? "Use the one-time password (OTP) below to reset your GEOCON-2026 portal password."
          : "Thank you for registering for GEOCON-2026. Please enter the 6-digit OTP below to verify your email address and activate your account."
      }
    </p>
    <div style="margin:24px 0;padding:18px;background:#EAF3F6;border:1px solid #0F7F8C;border-radius:12px;text-align:center;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:#0F7F8C;font-weight:700;">
        One-Time Password (Valid 10 Minutes)
      </div>
      <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#0B2A4A;margin-top:8px;">
        ${escapeHtml(otp)}
      </div>
    </div>
    <p style="margin:0;font-size:13px;color:#64748B;line-height:1.6;">
      For security, do not share this OTP with anyone. You have up to 5 verification attempts before a new code is required.
    </p>
  `;

  await sendMail({
    to,
    subject,
    title,
    bodyHtml,
    textFallback: `Dear ${name},\n\nYour GEOCON-2026 OTP is: ${otp}\nValid for 10 minutes.\n`,
  });
}

export interface SubmissionReceivedEmailPayload {
  to: string;
  name: string;
  regId: string;
  abstractTitle: string;
  mode: string;
  category: string;
  amount: number;
  transactionId: string;
  submittedAt: Date;
}

export async function sendSubmissionReceivedEmail(
  payload: SubmissionReceivedEmailPayload
): Promise<void> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const dashboardUrl = `${appUrl}/dashboard`;
  const categoryLabel = CATEGORY_LABELS[payload.category] || payload.category;
  const modeLabel = payload.mode === "POSTER" ? "Poster" : "Oral";

  const istFormatted = `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(payload.submittedAt)} IST`;

  const subject = `GEOCON-2026: Submission Received – Registration ID ${payload.regId}`;

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      Dear ${escapeHtml(payload.name)},
    </p>
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
      Thank you for registering for <strong>GEOCON-2026</strong>, the Golden Jubilee Conference on Geosciences, organised by the Department of Marine Geology and Geophysics, CUSAT.
    </p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#1E293B;">
      We have received your abstract and payment details. Your submission is now <strong>under review</strong> by the organising committee.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3F8FA;border:1px solid #D3E4EB;border-radius:10px;border-collapse:separate;margin-bottom:22px;">
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;width:38%;">Registration ID</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0F7F8C;">${escapeHtml(payload.regId)}</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Abstract Title</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(payload.abstractTitle)}</td>
      </tr>
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;font-weight:700;color:#0B2A4A;">Presentation Mode</td>
        <td style="padding:11px 14px;border-bottom:1px solid #D3E4EB;font-size:13px;color:#1E293B;">${escapeHtml(modeLabel)}</td>
      </tr>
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
      <strong>Next steps:</strong> Your payment will be verified and your abstract reviewed by the Technical Committee. You will receive another email once a decision is made. You can also track your status anytime from your dashboard.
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
      For any queries, contact <a href="mailto:geocon.cusat@gmail.com" style="color:#0F7F8C;font-weight:600;text-decoration:none;">geocon.cusat@gmail.com</a>.
    </p>

    <p style="margin:0;font-size:13px;line-height:1.65;color:#1E293B;">
      Warm regards,<br/>
      <strong>Organising Committee, GEOCON-2026</strong><br/>
      Department of Marine Geology and Geophysics, School of Marine Sciences<br/>
      Cochin University of Science and Technology, Kochi, Keralam &ndash; 682016
    </p>
  `;

  const textFallback = [
    `Dear ${payload.name},`,
    "",
    "Thank you for registering for GEOCON-2026, the Golden Jubilee Conference on Geosciences, organised by the Department of Marine Geology and Geophysics, CUSAT.",
    "",
    "We have received your abstract and payment details. Your submission is now under review by the organising committee.",
    "",
    `Registration ID: ${payload.regId}`,
    `Abstract Title: ${payload.abstractTitle}`,
    `Presentation Mode: ${modeLabel}`,
    `Category & Amount Paid: ${categoryLabel} — INR ${payload.amount}/-`,
    `Transaction ID: ${payload.transactionId}`,
    `Submitted On: ${istFormatted}`,
    "",
    "Next steps: Your payment will be verified and your abstract reviewed by the Technical Committee. You will receive another email once a decision is made.",
    `Track your status: ${dashboardUrl}`,
    "",
    "For any queries, contact geocon.cusat@gmail.com.",
    "",
    "Warm regards,",
    "Organising Committee, GEOCON-2026",
    "Department of Marine Geology and Geophysics, School of Marine Sciences",
    "Cochin University of Science and Technology, Kochi, Keralam - 682016",
    "",
    "This is an automated message. Please do not reply directly to this email.",
  ].join("\n");

  await sendMail({
    to: payload.to,
    subject,
    title: "Submission Received",
    bodyHtml,
    textFallback,
    customFooterNote: "This is an automated message. Please do not reply directly to this email.",
  });
}

export async function sendPaymentReviewEmail(
  to: string,
  name: string,
  status: "APPROVED" | "REJECTED",
  registrationCode: string | null,
  remark?: string | null
): Promise<void> {
  const isApproved = status === "APPROVED";
  const subject = isApproved
    ? "GEOCON-2026 — Registration Approved"
    : "GEOCON-2026 — Action Required: Payment Verification Issue";

  const bodyHtml = isApproved
    ? `
      <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px;line-height:1.6;">
        Congratulations! Your registration and payment for <strong>GEOCON-2026</strong> have been <strong style="color:#15803D;">APPROVED</strong>.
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
        Please sign in to your GEOCON-2026 dashboard to download your official Registration Confirmation PDF.
      </p>
    `
    : `
      <p style="margin:0 0 14px;line-height:1.6;">Dear ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px;line-height:1.6;">
        Your recent payment submission for <strong>GEOCON-2026</strong> could not be verified and has been marked as <strong style="color:#B91C1C;">REJECTED</strong>.
      </p>
      <div style="margin:18px 0;padding:16px 20px;background:#FEF2F2;border:1px solid #EF4444;border-radius:12px;">
        <div style="font-size:12px;text-transform:uppercase;color:#B91C1C;font-weight:700;">Committee Remark</div>
        <div style="font-size:14px;color:#7F1D1D;margin-top:6px;">${escapeHtml(remark || "Please verify transaction details and update your payment submission.")}</div>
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
      ? `Dear ${name},\n\nYour GEOCON-2026 registration is APPROVED. Registration ID: ${registrationCode}.`
      : `Dear ${name},\n\nYour payment submission was REJECTED. Remark: ${remark || "Please edit and resubmit."}`,
  });
}

export async function sendContactFormEmail(payload: {
  name: string;
  email: string;
  affiliation?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const contactTarget = process.env.CONFERENCE_CONTACT_EMAIL || "geocon.cusat@gmail.com";

  const bodyHtml = `
    <p style="margin:0 0 16px;line-height:1.6;">A new inquiry was submitted via the GEOCON-2026 website contact form:</p>
    <table width="100%" cellpadding="10" cellspacing="0" style="background:#F3F8FA;border-radius:10px;border:1px solid #D3E4EB;font-size:14px;">
      <tr><td style="font-weight:700;color:#0B2A4A;width:130px;">Name:</td><td>${escapeHtml(payload.name)}</td></tr>
      <tr><td style="font-weight:700;color:#0B2A4A;">Email:</td><td>${escapeHtml(payload.email)}</td></tr>
      <tr><td style="font-weight:700;color:#0B2A4A;">Affiliation:</td><td>${escapeHtml(payload.affiliation || "Not specified")}</td></tr>
      <tr><td style="font-weight:700;color:#0B2A4A;">Subject:</td><td>${escapeHtml(payload.subject)}</td></tr>
    </table>
    <div style="margin-top:18px;padding:16px;background:#FFFFFF;border:1px solid #D3E4EB;border-radius:10px;white-space:pre-wrap;line-height:1.6;">
      ${escapeHtml(payload.message)}
    </div>
  `;

  await sendMail({
    to: contactTarget,
    replyTo: payload.email,
    subject: `[GEOCON-2026 Contact] ${payload.subject}`,
    title: "New Conference Inquiry",
    bodyHtml,
    textFallback: `From: ${payload.name} <${payload.email}>\nAffiliation: ${payload.affiliation || "-"}\nSubject: ${payload.subject}\n\n${payload.message}`,
  });
}
