import fs from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb, PDFFont } from "pdf-lib";
import { CATEGORY_LABELS, SITE_CONFIG, type ParticipantCategory } from "@/config/site";
import { BRAND_ASSETS } from "@/config/brand";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
} from "@/lib/abstract-format";

const NAVY = rgb(11 / 255, 42 / 255, 74 / 255);
const GOLD = rgb(200 / 255, 150 / 255, 46 / 255);
const TEAL = rgb(15 / 255, 127 / 255, 140 / 255);
const ICE = rgb(234 / 255, 243 / 255, 246 / 255);
const DARK = rgb(30 / 255, 41 / 255, 59 / 255);
const MUTED = rgb(100 / 255, 116 / 255, 139 / 255);
const GREEN = rgb(21 / 255, 128 / 255, 61 / 255);
const GREEN_BG = rgb(236 / 255, 253 / 255, 245 / 255);

function sanitizePdfText(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\n]/g, " ");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const cleaned = sanitizePdfText(text);
  const paragraphs = cleaned.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

export async function generateConfirmationPdf(data: {
  registrationCode: string;
  name: string;
  email: string;
  phone: string;
  institution: string;
  category: string;
  cityCountry: string;
  participationType?: string | null;
  abstract?: {
    title: string;
    focalTheme?: string | null;
    authors: unknown;
    affiliations?: unknown;
    keywords?: string[];
    legacyAuthorsText?: string | null;
    mode: string;
    submittedAt: Date;
  } | null;
  payment: {
    amount: number;
    transactionId: string;
    paidDate: Date;
    reviewedAt: Date | null;
  };
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Header Banner
  page.drawRectangle({ x: 0, y: height - 125, width, height: 125, color: NAVY });
  page.drawRectangle({ x: 0, y: height - 130, width, height: 5, color: GOLD });

  page.drawText(SITE_CONFIG.fullName.toUpperCase(), {
    x: 42,
    y: height - 38,
    size: 9.5,
    font: fontBold,
    color: GOLD,
  });
  page.drawText(SITE_CONFIG.shortName, {
    x: 42,
    y: height - 68,
    size: 26,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(SITE_CONFIG.tagline, {
    x: 42,
    y: height - 90,
    size: 10,
    font: fontRegular,
    color: rgb(0.85, 0.9, 0.96),
  });
  page.drawText("Official Registration Acknowledgement & Confirmation", {
    x: 42,
    y: height - 110,
    size: 11,
    font: fontBold,
    color: GOLD,
  });

  try {
    const logoCandidates = [
      path.join(process.cwd(), "src/assets/pdf/geocon-white-520.png"),
      path.join(process.cwd(), "public/images/brand/geocon-white-520.png"),
    ];
    const logoPath = logoCandidates.find((p) => fs.existsSync(p));
    if (logoPath) {
      const logoBytes = fs.readFileSync(logoPath);
      const logoImage = await pdfDoc.embedPng(logoBytes);
      const drawW = 165;
      const drawH = drawW / BRAND_ASSETS.geocon.aspectRatio;
      page.drawImage(logoImage, {
        x: width - 42 - drawW,
        y: height - 125 + (125 - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  } catch {
    // Non-fatal fallback if static brand logo is unavailable
  }

  // Status + Registration ID Card
  let y = height - 165;
  page.drawRectangle({
    x: 42,
    y: y - 48,
    width: width - 84,
    height: 62,
    color: GREEN_BG,
    borderColor: GREEN,
    borderWidth: 1.5,
  });

  page.drawText("STATUS: APPROVED", {
    x: 58,
    y: y - 10,
    size: 13,
    font: fontBold,
    color: GREEN,
  });
  page.drawText(`Registration ID: ${sanitizePdfText(data.registrationCode)}`, {
    x: 58,
    y: y - 32,
    size: 12,
    font: fontBold,
    color: NAVY,
  });
  page.drawText(
    `Issued: ${new Date().toISOString().slice(0, 10)}`,
    {
      x: width - 170,
      y: y - 20,
      size: 10,
      font: fontRegular,
      color: DARK,
    }
  );

  // Participant Details Section
  y -= 82;
  const drawSectionTitle = (title: string) => {
    page.drawText(title, { x: 42, y, size: 12, font: fontBold, color: TEAL });
    y -= 6;
    page.drawRectangle({ x: 42, y, width: width - 84, height: 1.5, color: ICE });
    y -= 18;
  };

  const drawRow = (label: string, value: string) => {
    page.drawText(`${label}:`, { x: 42, y, size: 10, font: fontBold, color: NAVY });
    const lines = wrapText(value, fontRegular, 10, width - 220);
    for (let i = 0; i < lines.length; i++) {
      page.drawText(lines[i], { x: 185, y: y - i * 14, size: 10, font: fontRegular, color: DARK });
    }
    y -= Math.max(1, lines.length) * 14 + 6;
  };

  const isDelegate =
    data.participationType === "DELEGATE" && !data.abstract;

  drawSectionTitle("PARTICIPANT DETAILS");
  drawRow("Full Name", data.name);
  drawRow("Email Address", data.email);
  drawRow("Mobile Number", data.phone);
  drawRow("Institution", data.institution);
  drawRow("Category", CATEGORY_LABELS[data.category as ParticipantCategory] || data.category);
  drawRow("Participation Type", isDelegate ? "Delegate Registration (No Abstract)" : "Abstract & Registration");
  drawRow("City / Country", data.cityCountry || "India");

  y -= 10;
  drawSectionTitle("PAYMENT VERIFICATION DETAILS");
  drawRow("Amount Paid", `INR ${data.payment.amount}/-`);
  drawRow("Transaction / UTR ID", data.payment.transactionId);
  drawRow("Payment Date", data.payment.paidDate.toISOString().slice(0, 10));
  drawRow(
    "Approved On",
    data.payment.reviewedAt ? data.payment.reviewedAt.toISOString().slice(0, 10) : "Confirmed"
  );

  if (data.abstract) {
    y -= 10;
    drawSectionTitle("ABSTRACT SUBMISSION");
    drawRow("Abstract Title", data.abstract.title);
    drawRow("Focal Theme", data.abstract.focalTheme || "nil");
    drawRow(
      "Authors",
      formatAuthorsWithSuperscripts(data.abstract.authors, data.abstract.legacyAuthorsText)
    );
    const affLines = formatAffiliationsLines(data.abstract.affiliations);
    if (affLines.length > 0) {
      drawRow("Affiliations", affLines.join("; "));
    }
    if (Array.isArray(data.abstract.keywords) && data.abstract.keywords.length > 0) {
      drawRow("Keywords", data.abstract.keywords.join(", "));
    }
    drawRow("Preferred Mode", data.abstract.mode);
    drawRow("Submitted Date", data.abstract.submittedAt.toISOString().slice(0, 10));
  }

  // Note & Footer
  y -= 14;
  const noteLines = wrapText(
    isDelegate
      ? `Note: This computer-generated confirmation certifies that your delegate registration and fees payment have been verified by the ${SITE_CONFIG.shortName} Local Organising Committee.`
      : `Note: This computer-generated confirmation certifies that your registration fees payment has been verified by the ${SITE_CONFIG.shortName} Local Organising Committee. Final scientific programme scheduling (Oral/Poster) is determined by the Technical Committee.`,
    fontRegular,
    9,
    width - 84
  );
  for (const line of noteLines) {
    page.drawText(line, { x: 42, y, size: 9, font: fontRegular, color: MUTED });
    y -= 12;
  }

  page.drawRectangle({ x: 0, y: 0, width, height: 68, color: NAVY });
  page.drawText(
    "Department of Marine Geology and Geophysics",
    { x: 42, y: 44, size: 9.5, font: fontBold, color: GOLD }
  );
  page.drawText(
    "School of Marine Sciences, Cochin University of Science and Technology, Kochi, Keralam - 682016",
    { x: 42, y: 30, size: 8.5, font: fontRegular, color: rgb(0.9, 0.95, 1) }
  );
  page.drawText(
    `Email: ${SITE_CONFIG.contactEmail}  |  Website: ${SITE_CONFIG.websiteDisplay}`,
    { x: 42, y: 16, size: 8, font: fontRegular, color: rgb(0.75, 0.85, 0.95) }
  );

  return pdfDoc.save();
}
