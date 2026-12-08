import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { SITE_CONFIG, getRegistrationProgress } from "@/config/site";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
  getCorrespondingAuthorName,
} from "@/lib/abstract-format";
import { renderAbstractVolumeBuffer } from "@/lib/pdf/abstractVolume";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("registrations:export");
  if (access.error) return access.error;
  const admin = access.admin!;

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "pdf").toLowerCase();
  const singleUserId = searchParams.get("userId")?.trim() || null;
  const statusFilter = (searchParams.get("status") || "APPROVED").toUpperCase();
  const modeFilter = (searchParams.get("mode") || "ALL").toUpperCase();
  const sortBy = searchParams.get("sort") || "regId";
  const partParam = Math.max(1, Number(searchParams.get("part") || "1") || 1);
  const countOnly = searchParams.get("countOnly") === "1";

  const where: Prisma.AbstractWhereInput = {
    user: { role: "USER", deletedAt: null },
  };

  if (singleUserId) {
    where.userId = singleUserId;
  } else {
    if (statusFilter === "APPROVED") {
      where.user = { role: "USER", deletedAt: null, payment: { is: { status: "APPROVED" } } };
    }
    if (modeFilter === "ORAL" || modeFilter === "POSTER") {
      where.mode = modeFilter;
    }
  }

  const [abstractsRaw, settings] = await Promise.all([
    prisma.abstract.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true,
            institution: true,
            category: true,
            registrationCode: true,
            payment: { select: { status: true } },
          },
        },
      },
    }),
    getSiteSettings(),
  ]);

  // Apply deterministic sort order requested by admin
  const abstracts = [...abstractsRaw].sort((a, b) => {
    if (sortBy === "title") {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === "correspondingAuthor") {
      const pa = getCorrespondingAuthorName(a.authors, a.user.name);
      const pb = getCorrespondingAuthorName(b.authors, b.user.name);
      return pa.localeCompare(pb);
    }
    const ra = a.user.registrationCode || a.submittedAt.toISOString();
    const rb = b.user.registrationCode || b.submittedAt.toISOString();
    return ra.localeCompare(rb);
  });

  const partSize = SITE_CONFIG.abstractVolume.maxAbstractsPerPart;
  const totalParts = Math.max(1, Math.ceil(abstracts.length / partSize));

  if (countOnly) {
    return NextResponse.json(
      {
        total: abstracts.length,
        partSize,
        parts: totalParts,
      },
      { headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const auditIp = getClientIp(request);
  const auditUa = (request.headers.get("user-agent") || "").slice(0, 300) || null;

  if (format === "txt") {
    const blocks = abstracts.map((a, idx) => {
      const progress = getRegistrationProgress(true, a.user.payment?.status, "ABSTRACT");
      const affLines = formatAffiliationsLines(a.affiliations);
      return [
        `========================================================================`,
        `ABSTRACT #${idx + 1} | MODE: ${a.mode} | WORDS: ${a.wordCount} | STATUS: ${progress.label}`,
        `Title: ${a.title}`,
        `Focal Theme: ${a.focalTheme || "nil"}`,
        `Authors: ${formatAuthorsWithSuperscripts(a.authors, a.legacyAuthorsText)}`,
        affLines.length > 0 ? `Affiliations:\n${affLines.join("\n")}` : null,
        `Corresponding Author Email: ${a.correspondingEmail}`,
        a.keywords.length > 0 ? `Keywords: ${a.keywords.join(", ")}` : null,
        `Registrant: ${a.user.name} (${a.user.institution}) <${a.user.email}>`,
        `Submitted: ${a.submittedAt.toISOString()}`,
        ``,
        a.body,
        ``,
      ]
        .filter(Boolean)
        .join("\n");
    });

    const content =
      blocks.length > 0
        ? `${SITE_CONFIG.shortName} — SUBMITTED ABSTRACTS (${abstracts.length})\n\n` + blocks.join("\n")
        : "No abstracts match the selected filters.";

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "ABSTRACT_VOLUME_EXPORT",
        entityType: "Abstract",
        entityId: singleUserId || "volume",
        summary: `Exported ${abstracts.length} abstracts as TXT`,
        after: { format: "txt", count: abstracts.length, statusFilter, modeFilter },
        ip: auditIp,
        userAgent: auditUa,
      },
    });

    return new NextResponse(content, {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${SITE_CONFIG.shortName}-Abstracts.txt"`,
      },
    });
  }

  if (abstracts.length === 0) {
    return NextResponse.json(
      { error: "No abstracts match the selected export criteria." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  // Split automatically into balanced parts when volume exceeds maxAbstractsPerPart (75)
  const sliceStart = singleUserId ? 0 : (partParam - 1) * partSize;
  const sliceItems = singleUserId
    ? abstracts
    : abstracts.slice(sliceStart, sliceStart + partSize);

  const mapped = sliceItems.map((a) => ({
    id: a.id,
    registrationCode: a.user.registrationCode,
    title: a.title,
    authors: a.authors,
    affiliations: a.affiliations,
    keywords: a.keywords,
    legacyAuthorsText: a.legacyAuthorsText,
    correspondingEmail: a.correspondingEmail,
    mode: a.mode,
    body: a.body,
    wordCount: a.wordCount,
  }));

  const startingPageNumber = singleUserId ? 1 : sliceStart + 1;

  try {
    const pdfBuffer = await renderAbstractVolumeBuffer(mapped, {
      conferenceDates: settings.importantDates.conferenceDates,
      startingPageNumber,
    });

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "ABSTRACT_VOLUME_EXPORT",
        entityType: "Abstract",
        entityId: singleUserId || "volume",
        summary: `Exported ${mapped.length} abstracts as PDF${totalParts > 1 ? ` (Part ${partParam}/${totalParts})` : ""}`,
        after: {
          format: "pdf",
          count: mapped.length,
          statusFilter,
          modeFilter,
          sortBy,
          part: partParam,
        },
        ip: auditIp,
        userAgent: auditUa,
      },
    });

    const today = new Date().toISOString().slice(0, 10);
    const regId = abstracts[0]?.user.registrationCode || "Registration";
    const filename = singleUserId
      ? `${SITE_CONFIG.shortName}_${regId}_Abstract.pdf`
      : totalParts > 1
      ? `${SITE_CONFIG.shortName}_Abstract_Volume_${today}_Part-${partParam}-of-${totalParts}.pdf`
      : `${SITE_CONFIG.shortName}_Abstract_Volume_${today}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Length": String(pdfBuffer.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Admin PDF export error:", error);
    return NextResponse.json(
      { error: "Unable to generate PDF export right now. Please try again." },
      { status: 500, headers: ADMIN_NO_STORE_HEADERS }
    );
  }
}
