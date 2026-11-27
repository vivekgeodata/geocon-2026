import fs from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import { CATEGORY_LABELS, SITE_CONFIG, type ParticipantCategory } from "@/config/site";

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
  abstract?: {
    title: string;
    authors: string;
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
    const logoPath = path.join(process.cwd(), "public", "images", "brand", "logo-160.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      const logoImage = await pdfDoc.embedPng(logoBytes);
      page.drawImage(logoImage, {
        x: width - 122,
        y: height - 102,
        width: 78,
        height: 78,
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

  drawSectionTitle("PARTICIPANT DETAILS");
  drawRow("Full Name", data.name);
  drawRow("Email Address", data.email);
  drawRow("Mobile Number", data.phone);
  drawRow("Institution", data.institution);
  drawRow("Category", CATEGORY_LABELS[data.category as ParticipantCategory] || data.category);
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

  y -= 10;
  drawSectionTitle("ABSTRACT SUBMISSION");
  if (data.abstract) {
    drawRow("Abstract Title", data.abstract.title);
    drawRow("Authors", data.abstract.authors);
    drawRow("Preferred Mode", data.abstract.mode);
    drawRow("Submitted Date", data.abstract.submittedAt.toISOString().slice(0, 10));
  } else {
    drawRow("Abstract Status", "Registered Delegate (No abstract attached)");
  }

  // Note & Footer
  y -= 14;
  const noteLines = wrapText(
    `Note: This computer-generated confirmation certifies that your registration fee payment has been verified by the ${SITE_CONFIG.shortName} Organizing Committee. Final scientific programme scheduling (Oral/Poster) is determined by the Technical Committee.`,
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
    `${SITE_CONFIG.organisers[0]} | ${SITE_CONFIG.organisers[1]}`,
    { x: 42, y: 40, size: 8.5, font: fontBold, color: GOLD }
  );
  page.drawText(
    sanitizePdfText(`${SITE_CONFIG.address} | Email: ${SITE_CONFIG.contactEmail}`),
    { x: 42, y: 22, size: 8.5, font: fontRegular, color: rgb(0.85, 0.9, 0.96) }
  );

  return pdfDoc.save();
}

export async function generateAllAbstractsPdf(
  entries: Array<{
    registrationCode: string | null;
    userName: string;
    userEmail: string;
    institution: string;
    category: string;
    paymentStatus: string;
    title: string;
    authors: string;
    presentingEmail: string;
    mode: string;
    wordCount: number;
    body: string;
    submittedAt: Date;
  }>
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;

  let page: PDFPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 48;

  // Title banner
  page.drawRectangle({ x: 0, y: pageHeight - 100, width: pageWidth, height: 100, color: NAVY });
  page.drawRectangle({ x: 0, y: pageHeight - 104, width: pageWidth, height: 4, color: GOLD });
  page.drawText(`${SITE_CONFIG.shortName} | BOOK OF SUBMITTED ABSTRACTS`, {
    x: margin,
    y: pageHeight - 44,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    `Generated: ${new Date().toISOString().slice(0, 10)}   |   Total Abstracts: ${entries.length}`,
    {
      x: margin,
      y: pageHeight - 72,
      size: 10,
      font: fontBold,
      color: GOLD,
    }
  );
  y = pageHeight - 130;

  const ensureSpace = (neededHeight: number) => {
    if (y - neededHeight < 55) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 48;
    }
  };

  if (entries.length === 0) {
    page.drawText("No abstracts have been submitted yet.", {
      x: margin,
      y,
      size: 12,
      font: fontRegular,
      color: DARK,
    });
    return pdfDoc.save();
  }

  entries.forEach((item, index) => {
    ensureSpace(120);

    page.drawRectangle({
      x: margin,
      y: y - 18,
      width: maxWidth,
      height: 22,
      color: ICE,
    });
    page.drawText(
      sanitizePdfText(
        `#${index + 1}  |  Mode: ${item.mode}  |  Words: ${item.wordCount}  |  Payment: ${item.paymentStatus}`
      ),
      {
        x: margin + 8,
        y: y - 11,
        size: 9.5,
        font: fontBold,
        color: TEAL,
      }
    );
    y -= 34;

    const titleLines = wrapText(item.title, fontBold, 12, maxWidth);
    for (const line of titleLines) {
      ensureSpace(18);
      page.drawText(line, { x: margin, y, size: 12, font: fontBold, color: NAVY });
      y -= 16;
    }
    y -= 4;

    const metaLines = [
      ...wrapText(`Authors: ${item.authors}`, fontRegular, 9.5, maxWidth),
      ...wrapText(
        `Presenting Email: ${item.presentingEmail}   |   Submitted By: ${item.userName} (${item.institution})`,
        fontRegular,
        9,
        maxWidth
      ),
    ];
    for (const line of metaLines) {
      ensureSpace(14);
      page.drawText(line, { x: margin, y, size: 9.5, font: fontRegular, color: MUTED });
      y -= 13;
    }

    y -= 6;
    const bodyLines = wrapText(item.body, fontRegular, 10, maxWidth);
    for (const line of bodyLines) {
      ensureSpace(15);
      page.drawText(line, { x: margin, y, size: 10, font: fontRegular, color: DARK });
      y -= 14;
    }

    y -= 20;
    ensureSpace(10);
    page.drawRectangle({ x: margin, y, width: maxWidth, height: 1, color: ICE });
    y -= 20;
  });

  return pdfDoc.save();
}
