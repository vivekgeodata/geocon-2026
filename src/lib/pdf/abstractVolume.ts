import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { BRAND_ASSETS } from "@/config/brand";
import { SITE_CONFIG } from "@/config/site";
import {
  formatAffiliationParts,
  normalizeAffiliations,
  normalizeAuthors,
} from "@/lib/abstract-format";
import {
  PDF_COLORS,
  PDF_FONT_PATHS,
  PDF_FOOTER,
  PDF_HEADER,
  PDF_PAGE,
  PDF_TYPOGRAPHY,
} from "@/lib/pdf/layout";

export interface AbstractVolumeEntry {
  id: string;
  registrationCode: string | null;
  title: string;
  authors: unknown;
  affiliations: unknown;
  keywords: string[];
  legacyAuthorsText?: string | null;
  correspondingEmail: string;
  mode: string;
  body: string;
  wordCount?: number;
}

export interface AbstractVolumeRenderOptions {
  headerText?: string;
  footerText?: string;
  logoMode?: "geocon" | "sample-placeholder";
  conferenceDates?: string;
  startingPageNumber?: number;
}

type FontStyleKey = "Roman" | "Bold" | "Italic" | "BoldItalic" | "Fallback";

interface TextRun {
  text: string;
  style: FontStyleKey;
  color?: string;
  size?: number;
  baselineShift?: number;
  underline?: boolean;
  link?: string;
}

function buildHeaderLine(options?: AbstractVolumeRenderOptions): string {
  if (options?.headerText) return options.headerText;
  const datesText = options?.conferenceDates || SITE_CONFIG.abstractVolume.datesText;
  const { headerTitle } = SITE_CONFIG.abstractVolume;
  return datesText ? `${headerTitle} ${datesText}` : headerTitle;
}

function buildFooterLine(options?: AbstractVolumeRenderOptions): string {
  if (options?.footerText) return options.footerText;
  const { footerVenue, isbn } = SITE_CONFIG.abstractVolume;
  return isbn ? `${footerVenue}, ISBN: ${isbn}` : footerVenue;
}

function sanitizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

function resolveAssetBuffer(candidatePaths: string[]): Buffer | null {
  for (const candidate of candidatePaths) {
    try {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate);
      }
    } catch {
      // Ignore unreadable path and fall back to next candidate
    }
  }
  return null;
}

function splitRunsByGlyphSupport(
  doc: PDFKit.PDFDocument,
  text: string,
  primaryStyle: FontStyleKey,
  fontSize: number,
  hasFallbackFont: boolean
): Array<{ text: string; style: FontStyleKey }> {
  if (!hasFallbackFont || !/[^\x20-\x7E]/.test(text)) {
    return [{ text, style: primaryStyle }];
  }
  doc.font(primaryStyle).fontSize(fontSize);
  const activeFont = (doc as unknown as {
    _font?: { font?: { hasGlyphForCodePoint?: (cp: number) => boolean } };
  })._font;
  const hasGlyph = activeFont?.font?.hasGlyphForCodePoint?.bind(activeFont.font);
  if (!hasGlyph) return [{ text, style: primaryStyle }];

  const runs: Array<{ text: string; style: FontStyleKey }> = [];
  let curText = "";
  let curStyle: FontStyleKey = primaryStyle;

  for (const ch of text) {
    const cp = ch.codePointAt(0);
    const supported = cp === undefined || cp <= 0x20 || hasGlyph(cp);
    const targetStyle: FontStyleKey = supported ? primaryStyle : "Fallback";
    if (curText && targetStyle !== curStyle) {
      runs.push({ text: curText, style: curStyle });
      curText = "";
    }
    curStyle = targetStyle;
    curText += ch;
  }
  if (curText) runs.push({ text: curText, style: curStyle });
  return runs;
}

function ascenderHeight(doc: PDFKit.PDFDocument, style: FontStyleKey, fontSize: number): number {
  doc.font(style).fontSize(fontSize);
  const f = (doc as unknown as { _font?: { ascender?: number } })._font;
  return ((f?.ascender ?? 750) / 1000) * fontSize;
}

function measureStyledWidth(
  doc: PDFKit.PDFDocument,
  text: string,
  style: FontStyleKey,
  fontSize: number,
  hasFallbackFont = true
): number {
  if (!text) return 0;
  const segs = splitRunsByGlyphSupport(doc, text, style, fontSize, hasFallbackFont);
  let total = 0;
  for (const seg of segs) {
    doc.font(seg.style).fontSize(fontSize);
    total += doc.widthOfString(seg.text);
  }
  return total;
}

function drawAtBaseline(
  doc: PDFKit.PDFDocument,
  text: string,
  x: number,
  baselineY: number,
  style: FontStyleKey,
  fontSize: number,
  color: string = PDF_COLORS.ink,
  hasFallbackFont = true
): number {
  if (!text) return 0;
  const segs = splitRunsByGlyphSupport(doc, text, style, fontSize, hasFallbackFont);
  let cursorX = x;
  for (const seg of segs) {
    doc.font(seg.style).fontSize(fontSize).fillColor(color);
    const asc = ascenderHeight(doc, seg.style, fontSize);
    doc.text(seg.text, cursorX, baselineY - asc, {
      lineBreak: false,
      features: ["kern"],
    });
    cursorX += doc.widthOfString(seg.text);
  }
  return cursorX - x;
}

function measureRunsWidth(doc: PDFKit.PDFDocument, runs: TextRun[]): number {
  let w = 0;
  for (const r of runs) {
    w += measureStyledWidth(doc, r.text, r.style, r.size ?? PDF_TYPOGRAPHY.body.fontSize);
  }
  return w;
}

function drawRunsAtBaseline(
  doc: PDFKit.PDFDocument,
  runs: TextRun[],
  startX: number,
  baselineY: number
): void {
  let cursorX = startX;
  for (const run of runs) {
    const sz = run.size ?? PDF_TYPOGRAPHY.body.fontSize;
    const color = run.color ?? PDF_COLORS.ink;
    const drawY = baselineY - (run.baselineShift ?? 0);
    const w = drawAtBaseline(doc, run.text, cursorX, drawY, run.style, sz, color);
    if (run.underline && w > 0) {
      doc
        .save()
        .fillColor(color)
        .rect(
          cursorX,
          drawY + PDF_TYPOGRAPHY.email.underlineOffsetY,
          w,
          PDF_TYPOGRAPHY.email.underlineWidth
        )
        .fill()
        .restore();
    }
    if (run.link && w > 0) {
      doc.link(cursorX, drawY - sz, w, sz + 3, run.link);
    }
    cursorX += w;
  }
}

function wrapTextToLines(
  doc: PDFKit.PDFDocument,
  text: string,
  maxWidth: number,
  style: FontStyleKey,
  fontSize: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureStyledWidth(doc, candidate, style, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (measureStyledWidth(doc, word, style, fontSize) <= maxWidth) {
      current = word;
    } else {
      // Split unusually long unbroken token cleanly across maxWidth
      let part = "";
      for (const ch of word) {
        const next = part + ch;
        if (measureStyledWidth(doc, next, style, fontSize) > maxWidth && part) {
          lines.push(part);
          part = ch;
        } else {
          part = next;
        }
      }
      current = part;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function wrapRunsByAtoms(
  doc: PDFKit.PDFDocument,
  atoms: Array<{ runs: TextRun[]; trimTrailingOnLineEnd?: boolean }>,
  maxWidth: number
): TextRun[][] {
  const lines: TextRun[][] = [];
  let curLine: Array<{ runs: TextRun[]; trimTrailingOnLineEnd?: boolean }> = [];
  let curWidth = 0;

  const flushLine = () => {
    if (curLine.length === 0) return;
    const flat: TextRun[] = [];
    curLine.forEach((atom, idx) => {
      const isLast = idx === curLine.length - 1;
      atom.runs.forEach((run, rIdx) => {
        const isLastRun = rIdx === atom.runs.length - 1;
        const txt = isLast && isLastRun && atom.trimTrailingOnLineEnd
          ? run.text.replace(/\s+$/, "")
          : run.text;
        if (txt) flat.push({ ...run, text: txt });
      });
    });
    if (flat.length > 0) lines.push(flat);
    curLine = [];
    curWidth = 0;
  };

  for (const atom of atoms) {
    const atomW = measureRunsWidth(doc, atom.runs);
    const trimmedAtomW = atom.trimTrailingOnLineEnd
      ? measureRunsWidth(
          doc,
          atom.runs.map((r, i) =>
            i === atom.runs.length - 1 ? { ...r, text: r.text.replace(/\s+$/, "") } : r
          )
        )
      : atomW;

    if (curLine.length > 0 && curWidth + trimmedAtomW > maxWidth) {
      flushLine();
    }
    curLine.push(atom);
    curWidth += atomW;
  }
  flushLine();
  return lines;
}

function drawChromeForPage(
  doc: PDFKit.PDFDocument,
  pageNumber: number,
  headerLine: string,
  footerLine: string,
  logoMode: "geocon" | "sample-placeholder",
  geoconLogoBuffer: Buffer | null
): void {
  const ruleColor =
    logoMode === "geocon"
      ? SITE_CONFIG.abstractVolume.accentColor || PDF_COLORS.ruleBlue
      : PDF_COLORS.ruleBlue;

  // Header logo or sample square placeholder
  let headerRightLimitX: number = PDF_HEADER.textRightX;
  let drewGeoconLogo = false;
  if (logoMode === "geocon" && geoconLogoBuffer) {
    try {
      const logoWidth = PDF_HEADER.geoconLogo.maxWidth;
      const logoHeight = logoWidth / BRAND_ASSETS.geocon.aspectRatio;
      const logoX = PDF_HEADER.geoconLogo.rightX - logoWidth;
      const logoY = PDF_HEADER.geoconLogo.topY;
      doc.image(geoconLogoBuffer, logoX, logoY, { width: logoWidth, height: logoHeight });
      headerRightLimitX = logoX - PDF_HEADER.geoconLogo.textClearGap;
      drewGeoconLogo = true;
    } catch {
      drewGeoconLogo = false;
    }
  }
  if (!drewGeoconLogo && logoMode !== "geocon") {
    doc
      .save()
      .strokeColor(ruleColor)
      .lineWidth(0.75)
      .rect(
        PDF_HEADER.sampleLogo.x,
        PDF_HEADER.sampleLogo.y,
        PDF_HEADER.sampleLogo.width,
        PDF_HEADER.sampleLogo.height
      )
      .stroke()
      .restore();
  }

  // Header text right-aligned (auto-scale down slightly if long event title approaches logo)
  const hMaxW = Math.max(120, headerRightLimitX - PDF_HEADER.ruleX1);
  let headerFontSize: number = PDF_HEADER.fontSize;
  let hWidth = measureStyledWidth(doc, headerLine, "Italic", headerFontSize);
  while (hWidth > hMaxW && headerFontSize > 8.2) {
    headerFontSize = Math.round((headerFontSize - 0.2) * 100) / 100;
    hWidth = measureStyledWidth(doc, headerLine, "Italic", headerFontSize);
  }
  drawAtBaseline(
    doc,
    headerLine,
    headerRightLimitX - hWidth,
    PDF_HEADER.textBaselineY,
    "Italic",
    headerFontSize,
    PDF_COLORS.ink
  );

  // Header blue rule
  doc
    .save()
    .strokeColor(ruleColor)
    .lineWidth(PDF_HEADER.ruleWidth)
    .moveTo(PDF_HEADER.ruleX1, PDF_HEADER.ruleY)
    .lineTo(PDF_HEADER.ruleX2, PDF_HEADER.ruleY)
    .stroke()
    .restore();

  // Footer rule
  doc
    .save()
    .strokeColor(ruleColor)
    .lineWidth(PDF_FOOTER.ruleWidth)
    .moveTo(PDF_FOOTER.ruleX1, PDF_FOOTER.ruleY)
    .lineTo(PDF_FOOTER.ruleX2, PDF_FOOTER.ruleY)
    .stroke()
    .restore();

  // Footer text right-aligned
  const fMaxW = PDF_FOOTER.textRightX - PDF_FOOTER.ruleX1;
  let fText = footerLine;
  let fWidth = measureStyledWidth(doc, fText, "Italic", PDF_FOOTER.textFontSize);
  if (fWidth > fMaxW) {
    const fLines = wrapTextToLines(doc, fText, fMaxW, "Italic", PDF_FOOTER.textFontSize);
    fText = fLines[0] || fText;
    fWidth = measureStyledWidth(doc, fText, "Italic", PDF_FOOTER.textFontSize);
  }
  drawAtBaseline(
    doc,
    fText,
    PDF_FOOTER.textRightX - fWidth,
    PDF_FOOTER.textBaselineY,
    "Italic",
    PDF_FOOTER.textFontSize,
    PDF_COLORS.ink
  );

  // Footer page number box + white numeral
  const boxColor =
    logoMode === "geocon"
      ? SITE_CONFIG.abstractVolume.pageBoxColor || PDF_COLORS.pageBoxNavy
      : PDF_COLORS.pageBoxNavy;
  doc
    .save()
    .fillColor(boxColor)
    .rect(
      PDF_FOOTER.pageBoxX,
      PDF_FOOTER.pageBoxY,
      PDF_FOOTER.pageBoxWidth,
      PDF_FOOTER.pageBoxHeight
    )
    .fill()
    .restore();

  const pageStr = String(pageNumber);
  const pageNumW = measureStyledWidth(doc, pageStr, "Roman", PDF_FOOTER.pageNumFontSize);
  drawAtBaseline(
    doc,
    pageStr,
    PDF_FOOTER.pageBoxX + (PDF_FOOTER.pageBoxWidth - pageNumW) / 2,
    PDF_FOOTER.pageNumBaselineY,
    "Roman",
    PDF_FOOTER.pageNumFontSize,
    PDF_COLORS.white
  );
}

function initAbstractVolumeDoc(options?: AbstractVolumeRenderOptions): {
  doc: PDFKit.PDFDocument;
  logoMode: "geocon" | "sample-placeholder";
  headerLine: string;
  footerLine: string;
  geoconLogoBuffer: Buffer | null;
} {
  const logoMode = options?.logoMode ?? "geocon";
  const headerLine = buildHeaderLine(options);
  const footerLine = buildFooterLine(options);

  const geoconLogoBuffer =
    logoMode === "geocon"
      ? resolveAssetBuffer([
          path.join(process.cwd(), "src/assets/pdf/geocon-520.png"),
          path.join(process.cwd(), "public/images/brand/geocon-520.png"),
        ])
      : null;

  const romanBuf = resolveAssetBuffer([
    path.join(process.cwd(), "src/assets/pdf/Domitian-Roman.otf"),
    path.join(process.cwd(), PDF_FONT_PATHS.roman),
  ]);
  const boldBuf = resolveAssetBuffer([
    path.join(process.cwd(), "src/assets/pdf/Domitian-Bold.otf"),
    path.join(process.cwd(), PDF_FONT_PATHS.bold),
  ]);
  const italicBuf = resolveAssetBuffer([
    path.join(process.cwd(), "src/assets/pdf/Domitian-Italic.otf"),
    path.join(process.cwd(), PDF_FONT_PATHS.italic),
  ]);
  const boldItalicBuf = resolveAssetBuffer([
    path.join(process.cwd(), "src/assets/pdf/Domitian-BoldItalic.otf"),
    path.join(process.cwd(), PDF_FONT_PATHS.boldItalic),
  ]);
  const fallbackBuf = resolveAssetBuffer([
    path.join(process.cwd(), "src/assets/pdf/DejaVuSerif.ttf"),
    path.join(process.cwd(), PDF_FONT_PATHS.fallback),
  ]);

  // Pass font directly so PDFDocument constructor never tries to load Helvetica.cjs
  const doc = new PDFDocument({
    size: [PDF_PAGE.width, PDF_PAGE.height],
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    autoFirstPage: false,
    compress: true,
    font: (romanBuf ?? "Times-Roman") as unknown as string,
    info: {
      Title: `${SITE_CONFIG.shortName} Abstracts Volume`,
      Author: SITE_CONFIG.shortName,
      Subject: SITE_CONFIG.fullName,
    },
  });

  if (romanBuf) doc.registerFont("Roman", romanBuf);
  else doc.registerFont("Roman", "Times-Roman");

  if (boldBuf) doc.registerFont("Bold", boldBuf);
  else doc.registerFont("Bold", "Times-Bold");

  if (italicBuf) doc.registerFont("Italic", italicBuf);
  else doc.registerFont("Italic", "Times-Italic");

  if (boldItalicBuf) doc.registerFont("BoldItalic", boldItalicBuf);
  else doc.registerFont("BoldItalic", "Times-BoldItalic");

  if (fallbackBuf) doc.registerFont("Fallback", fallbackBuf);
  else if (romanBuf) doc.registerFont("Fallback", romanBuf);
  else doc.registerFont("Fallback", "Times-Roman");

  return { doc, logoMode, headerLine, footerLine, geoconLogoBuffer };
}

function writeAbstractVolumeContent(
  doc: PDFKit.PDFDocument,
  abstracts: AbstractVolumeEntry[],
  ctx: {
    logoMode: "geocon" | "sample-placeholder";
    headerLine: string;
    footerLine: string;
    geoconLogoBuffer: Buffer | null;
    startingPageNumber?: number;
    autoEnd?: boolean;
  }
): void {
  const { logoMode, headerLine, footerLine, geoconLogoBuffer } = ctx;
  let pageNumber = (ctx.startingPageNumber ?? 1) - 1;

  const startFreshPage = (): number => {
    pageNumber += 1;
    doc.addPage({
      size: [PDF_PAGE.width, PDF_PAGE.height],
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
    drawChromeForPage(doc, pageNumber, headerLine, footerLine, logoMode, geoconLogoBuffer);
    return PDF_PAGE.titleFirstBaselineY;
  };

  for (const abs of abstracts) {
    let y = startFreshPage();

    const ensureSpace = (stepBelow: number = 0) => {
      if (y + stepBelow > PDF_PAGE.maxContentBaselineY) {
        y = startFreshPage();
      }
    };

    // 1. Title (Bold Uppercase Centered)
    const titleUpper = sanitizeText(abs.title || "").trim().toUpperCase();
    const titleLines = wrapTextToLines(
      doc,
      titleUpper,
      PDF_PAGE.contentWidth,
      "Bold",
      PDF_TYPOGRAPHY.title.fontSize
    );
    titleLines.forEach((line, idx) => {
      if (idx > 0) {
        y += PDF_TYPOGRAPHY.title.lineStep;
        ensureSpace();
      }
      const lw = measureStyledWidth(doc, line, "Bold", PDF_TYPOGRAPHY.title.fontSize);
      drawAtBaseline(
        doc,
        line,
        PDF_PAGE.contentCenterX - lw / 2,
        y,
        "Bold",
        PDF_TYPOGRAPHY.title.fontSize,
        PDF_COLORS.ink
      );
    });

    // 2. Authors (Bold Centered with Superscript Affiliations & Corresponding *)
    const authors = normalizeAuthors(abs.authors);
    if (authors.length > 0) {
      y += PDF_TYPOGRAPHY.title.gapAfterToAuthors;
      const authorAtoms = authors.map((author, idx) => {
        const supText = `${author.affiliationIds.join(",")}${author.isCorresponding ? "*" : ""}`;
        const runs: TextRun[] = [
          {
            text: author.name,
            style: "Bold",
            size: PDF_TYPOGRAPHY.authors.fontSize,
          },
        ];
        if (supText) {
          runs.push({
            text: supText,
            style: "Bold",
            size: PDF_TYPOGRAPHY.authors.fontSize * PDF_TYPOGRAPHY.authors.supSizeRatio,
            baselineShift: PDF_TYPOGRAPHY.authors.supBaselineLift,
          });
        }
        if (idx < authors.length - 1) {
          runs.push({
            text: ", ",
            style: "Bold",
            size: PDF_TYPOGRAPHY.authors.fontSize,
          });
        }
        return { runs, trimTrailingOnLineEnd: true };
      });
      const authorLines = wrapRunsByAtoms(doc, authorAtoms, PDF_PAGE.contentWidth);
      authorLines.forEach((lineRuns, idx) => {
        if (idx > 0) y += PDF_TYPOGRAPHY.authors.lineStep;
        ensureSpace();
        const lw = measureRunsWidth(doc, lineRuns);
        drawRunsAtBaseline(doc, lineRuns, PDF_PAGE.contentCenterX - lw / 2, y);
      });
    } else if (abs.legacyAuthorsText?.trim()) {
      y += PDF_TYPOGRAPHY.title.gapAfterToAuthors;
      const legacyLines = wrapTextToLines(
        doc,
        sanitizeText(abs.legacyAuthorsText),
        PDF_PAGE.contentWidth,
        "Bold",
        PDF_TYPOGRAPHY.legacyAuthors.fontSize
      );
      legacyLines.forEach((line, idx) => {
        if (idx > 0) y += PDF_TYPOGRAPHY.legacyAuthors.lineStep;
        ensureSpace();
        const lw = measureStyledWidth(doc, line, "Bold", PDF_TYPOGRAPHY.legacyAuthors.fontSize);
        drawAtBaseline(
          doc,
          line,
          PDF_PAGE.contentCenterX - lw / 2,
          y,
          "Bold",
          PDF_TYPOGRAPHY.legacyAuthors.fontSize,
          PDF_COLORS.ink
        );
      });
    }

    // 3. Affiliations (Centered, each prefixed with its superscript ID on its first line)
    const affiliations = normalizeAffiliations(abs.affiliations);
    if (affiliations.length > 0) {
      y += PDF_TYPOGRAPHY.authors.gapAfterToAffil;
      affiliations.forEach((aff, affIdx) => {
        if (affIdx > 0) y += PDF_TYPOGRAPHY.affiliations.lineStep;
        const parts = formatAffiliationParts(aff);
        const rawSegments =
          parts.lines.length > 0
            ? parts.lines
            : aff.text
              ? sanitizeText(aff.text)
                  .split(/\n+/)
                  .map((s) => s.trim())
                  .filter(Boolean)
              : [];

        const wrapped: string[] = [];
        rawSegments
          .flatMap((s) =>
            sanitizeText(s)
              .split(/\n+/)
              .map((line) => line.trim())
              .filter(Boolean)
          )
          .forEach((seg) => {
            wrapped.push(
              ...wrapTextToLines(
                doc,
                seg,
                PDF_PAGE.contentWidth - 14,
                "Roman",
                PDF_TYPOGRAPHY.affiliations.fontSize
              )
            );
          });

        const linesToDraw = wrapped.length > 0 ? wrapped : rawSegments;
        linesToDraw.forEach((line, lIdx) => {
          if (lIdx > 0) y += PDF_TYPOGRAPHY.affiliations.lineStep;
          ensureSpace();
          const lineRuns: TextRun[] = [];
          if (lIdx === 0) {
            lineRuns.push({
              text: String(aff.id),
              style: "Roman",
              size:
                PDF_TYPOGRAPHY.affiliations.fontSize *
                PDF_TYPOGRAPHY.affiliations.supSizeRatio,
              baselineShift: PDF_TYPOGRAPHY.affiliations.supBaselineLift,
            });
          }
          lineRuns.push({
            text: line,
            style: "Roman",
            size: PDF_TYPOGRAPHY.affiliations.fontSize,
          });
          const lw = measureRunsWidth(doc, lineRuns);
          drawRunsAtBaseline(doc, lineRuns, PDF_PAGE.contentCenterX - lw / 2, y);
        });
      });
    }

    // 4. Email (* in black + Email: addr in blue underlined, centered)
    if (abs.correspondingEmail?.trim()) {
      y +=
        affiliations.length > 0
          ? PDF_TYPOGRAPHY.affiliations.gapAfterToEmail
          : PDF_TYPOGRAPHY.authors.gapAfterToAffil;
      ensureSpace();
      const emailLinkText = `Email: ${abs.correspondingEmail.trim()}`;
      const emailColor =
        logoMode === "geocon"
          ? SITE_CONFIG.abstractVolume.linkColor || PDF_COLORS.linkBlue
          : PDF_COLORS.linkBlue;
      const emailRuns: TextRun[] = [
        {
          text: "*",
          style: "Italic",
          size: PDF_TYPOGRAPHY.email.fontSize,
          color: PDF_COLORS.ink,
        },
        {
          text: emailLinkText,
          style: "Italic",
          size: PDF_TYPOGRAPHY.email.fontSize,
          color: emailColor,
          underline: true,
          link: `mailto:${abs.correspondingEmail.trim()}`,
        },
      ];
      const ew = measureRunsWidth(doc, emailRuns);
      drawRunsAtBaseline(doc, emailRuns, PDF_PAGE.contentCenterX - ew / 2, y);
    }

    // 5. Abstract Body (Justified paragraphs, 16.08 pt leading, 6.0 pt paragraph gap)
    const paragraphs = sanitizeText(abs.body || "")
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (paragraphs.length > 0) {
      y += PDF_TYPOGRAPHY.email.gapAfterToBody;
      paragraphs.forEach((para, pIdx) => {
        if (pIdx > 0) {
          y += PDF_TYPOGRAPHY.body.lineStep + PDF_TYPOGRAPHY.body.paragraphGap;
        }
        const pLines = wrapTextToLines(
          doc,
          para,
          PDF_PAGE.contentWidth,
          "Roman",
          PDF_TYPOGRAPHY.body.fontSize
        );
        pLines.forEach((line, lIdx) => {
          if (lIdx > 0) y += PDF_TYPOGRAPHY.body.lineStep;
          ensureSpace();
          const isLastLine = lIdx === pLines.length - 1;
          const words = line.split(" ");
          if (isLastLine || words.length <= 1) {
            drawAtBaseline(
              doc,
              line,
              PDF_PAGE.marginLeft,
              y,
              "Roman",
              PDF_TYPOGRAPHY.body.fontSize,
              PDF_COLORS.ink
            );
          } else {
            const wordsWidth = words.reduce(
              (sum, w) => sum + measureStyledWidth(doc, w, "Roman", PDF_TYPOGRAPHY.body.fontSize),
              0
            );
            const spaceGap = (PDF_PAGE.contentWidth - wordsWidth) / (words.length - 1);
            let cursorX = PDF_PAGE.marginLeft;
            for (let wi = 0; wi < words.length; wi++) {
              const ww = drawAtBaseline(
                doc,
                words[wi],
                cursorX,
                y,
                "Roman",
                PDF_TYPOGRAPHY.body.fontSize,
                PDF_COLORS.ink
              );
              cursorX += ww + spaceGap;
            }
          }
        });
      });
    }

    // 6. Keywords (BoldItalic label + Italic list, left-aligned)
    if (Array.isArray(abs.keywords) && abs.keywords.length > 0) {
      const kwJoined = abs.keywords
        .map((k) => sanitizeText(String(k || "")).trim())
        .filter(Boolean)
        .join(", ");
      const kwTokens = kwJoined ? kwJoined.split(/\s+/).filter(Boolean) : [];
      if (kwTokens.length > 0) {
        y += PDF_TYPOGRAPHY.body.lineStep + PDF_TYPOGRAPHY.body.gapBeforeKeywords;
        ensureSpace();
        const kwAtoms: Array<{ runs: TextRun[]; trimTrailingOnLineEnd?: boolean }> = [
          {
            runs: [
              {
                text: "Keywords: ",
                style: "BoldItalic",
                size: PDF_TYPOGRAPHY.keywords.fontSize,
              },
            ],
            trimTrailingOnLineEnd: true,
          },
          ...kwTokens.map((tok, idx) => ({
            runs: [
              {
                text: idx < kwTokens.length - 1 ? `${tok} ` : tok,
                style: "Italic" as FontStyleKey,
                size: PDF_TYPOGRAPHY.keywords.fontSize,
              },
            ],
            trimTrailingOnLineEnd: true,
          })),
        ];
        const kwLines = wrapRunsByAtoms(doc, kwAtoms, PDF_PAGE.contentWidth);
        kwLines.forEach((lineRuns, lIdx) => {
          if (lIdx > 0) y += PDF_TYPOGRAPHY.keywords.lineStep;
          ensureSpace();
          drawRunsAtBaseline(doc, lineRuns, PDF_PAGE.marginLeft, y);
        });
      }
    }
  }

  if (ctx.autoEnd !== false) {
    doc.end();
  }
}

export function createAbstractVolumePdfDocument(
  abstracts: AbstractVolumeEntry[],
  options?: AbstractVolumeRenderOptions & { autoEnd?: boolean }
): PDFKit.PDFDocument {
  const ctx = initAbstractVolumeDoc(options);
  writeAbstractVolumeContent(ctx.doc, abstracts, {
    ...ctx,
    startingPageNumber: options?.startingPageNumber,
    autoEnd: options?.autoEnd,
  });
  return ctx.doc;
}

export async function renderAbstractVolumeStream(
  abstracts: AbstractVolumeEntry[],
  options?: AbstractVolumeRenderOptions
): Promise<NodeJS.ReadableStream> {
  return createAbstractVolumePdfDocument(abstracts, options);
}

/**
 * Renders an Abstract Volume PDF deterministically into a Node Buffer,
 * attaching stream listeners before any PDFKit draw/end calls to prevent
 * synchronous stream completion races on serverless runtimes.
 */
export async function renderAbstractVolumeBuffer(
  abstracts: AbstractVolumeEntry[],
  options?: AbstractVolumeRenderOptions
): Promise<Buffer> {
  const ctx = initAbstractVolumeDoc(options);
  const { doc } = ctx;

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      writeAbstractVolumeContent(doc, abstracts, {
        ...ctx,
        startingPageNumber: options?.startingPageNumber,
        autoEnd: true,
      });
    } catch (err) {
      reject(err);
    }
  });
}
