import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import {
  CATEGORY_LABELS,
  PARTICIPATION_TYPE_META,
  getRegistrationProgress,
  type ParticipantCategory,
} from "@/config/site";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
  getCorrespondingAuthorName,
} from "@/lib/abstract-format";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("registrations:export");
  if (access.error) return access.error;
  const admin = access.admin!;

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "csv").toLowerCase();
  const status = (searchParams.get("status") || "ALL").toUpperCase();
  const category = (searchParams.get("category") || "ALL").toUpperCase();
  const mode = (searchParams.get("mode") || "ALL").toUpperCase();
  const participationType = (searchParams.get("participationType") || "ALL").toUpperCase();
  const includeDeleted = searchParams.get("includeDeleted") === "1";
  const idsParam = (searchParams.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const andClauses: Prisma.UserWhereInput[] = [{ role: "USER" }];
  if (!includeDeleted) {
    andClauses.push({ deletedAt: null });
  }
  if (idsParam.length > 0) {
    andClauses.push({ id: { in: idsParam.slice(0, 500) } });
  }
  if (category !== "ALL") {
    andClauses.push({ category });
  }
  if (participationType === "ABSTRACT") {
    andClauses.push({ participationType: "ABSTRACT" });
  } else if (participationType === "DELEGATE") {
    andClauses.push({ participationType: "DELEGATE" });
  } else if (participationType === "UNDECIDED") {
    andClauses.push({ participationType: null });
  }
  if (mode === "ORAL" || mode === "POSTER") {
    andClauses.push({ abstract: { is: { mode } } });
  }
  if (status === "NOT_SUBMITTED") {
    andClauses.push({ abstract: { is: null }, payment: { is: null } });
  } else if (status === "PAYMENT_PENDING") {
    andClauses.push({ abstract: { isNot: null }, payment: { is: null } });
  } else if (status === "PAYMENT_SUBMITTED") {
    andClauses.push({
      participationType: { not: "DELEGATE" },
      abstract: { is: null },
      payment: { is: { status: "PENDING" } },
    });
  } else if (status === "PENDING" || status === "UNDER_REVIEW") {
    andClauses.push({
      payment: { is: { status: "PENDING" } },
      OR: [{ participationType: "DELEGATE" }, { abstract: { isNot: null } }],
    });
  } else if (status === "APPROVED" || status === "REJECTED") {
    andClauses.push({ payment: { is: { status } } });
  }

  const [users, settings] = await Promise.all([
    prisma.user.findMany({
      where: { AND: andClauses },
      orderBy: { createdAt: "desc" },
      include: {
        abstract: true,
        payment: true,
      },
    }),
    getSiteSettings(),
  ]);

  const rows = users.map((u) => {
    const feeDue = u.feeDue ?? getFeeForCategory(u.category, settings.fees);
    const { label: statusLabel } = getRegistrationProgress(
      Boolean(u.abstract),
      u.payment?.status,
      u.participationType
    );
    const participationLabel = u.participationType
      ? PARTICIPATION_TYPE_META[u.participationType].shortLabel
      : "Not Selected";
    return {
      registrationId: u.registrationCode || "-",
      participation: participationLabel,
      name: u.name,
      email: u.email,
      phone: u.phone,
      institution: u.institution,
      category: CATEGORY_LABELS[u.category as ParticipantCategory] || u.category,
      cityCountry: u.cityCountry || "-",
      verified: u.isVerified ? "Yes" : "No",
      overallStatus: statusLabel,
      abstractTitle: u.abstract?.title || "-",
      focalTheme: u.abstract ? u.abstract.focalTheme || "nil" : "-",
      authorsWithAffiliations: u.abstract
        ? formatAuthorsWithSuperscripts(u.abstract.authors, u.abstract.legacyAuthorsText)
        : "-",
      affiliations: u.abstract
        ? formatAffiliationsLines(u.abstract.affiliations).join(" | ") || "-"
        : "-",
      correspondingAuthor: u.abstract
        ? getCorrespondingAuthorName(u.abstract.authors, u.name)
        : "-",
      correspondingEmail: u.abstract?.correspondingEmail || "-",
      presentationMode: u.abstract?.mode || "-",
      keywords: u.abstract?.keywords?.length ? u.abstract.keywords.join(", ") : "-",
      abstractBody: u.abstract?.body || "-",
      wordCount: u.abstract?.wordCount ?? "-",
      feeDueInr: feeDue,
      paymentAmountInr: u.payment?.amount ?? "-",
      transactionId: u.payment?.transactionId || "-",
      paidDate: u.payment?.paidDate ? u.payment.paidDate.toISOString().slice(0, 10) : "-",
      adminRemark: u.payment?.adminRemark || "-",
      registeredAt: u.createdAt.toISOString().slice(0, 10),
    };
  });

  await prisma.auditLog.create({
    data: {
      adminId: admin.id,
      adminEmail: admin.email,
      action: "REGISTRATIONS_EXPORT",
      entityType: "Registration",
      entityId: "export",
      summary: `Exported ${rows.length} registrations as ${format.toUpperCase()}`,
      after: { format, count: rows.length, participationType, status, category },
      ip: getClientIp(request),
      userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
    },
  });

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("GEOCON-2026 Registrations");

    sheet.columns = [
      { header: "Registration ID", key: "registrationId", width: 18 },
      { header: "Participation", key: "participation", width: 22 },
      { header: "Full Name", key: "name", width: 24 },
      { header: "Email", key: "email", width: 28 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "Institution", key: "institution", width: 30 },
      { header: "Category", key: "category", width: 26 },
      { header: "City / Country", key: "cityCountry", width: 18 },
      { header: "Email Verified", key: "verified", width: 14 },
      { header: "Status", key: "overallStatus", width: 18 },
      { header: "Abstract Title", key: "abstractTitle", width: 38 },
      { header: "Focal Theme", key: "focalTheme", width: 36 },
      { header: "Authors", key: "authorsWithAffiliations", width: 34 },
      { header: "Affiliations", key: "affiliations", width: 42 },
      { header: "Corresponding Author", key: "correspondingAuthor", width: 24 },
      { header: "Corresponding Author Email", key: "correspondingEmail", width: 28 },
      { header: "Mode", key: "presentationMode", width: 12 },
      { header: "Keywords", key: "keywords", width: 28 },
      { header: "Abstract", key: "abstractBody", width: 55 },
      { header: "Word Count", key: "wordCount", width: 12 },
      { header: "Fee Due (INR)", key: "feeDueInr", width: 14 },
      { header: "Amount Paid (INR)", key: "paymentAmountInr", width: 16 },
      { header: "Transaction / UTR ID", key: "transactionId", width: 24 },
      { header: "Paid Date", key: "paidDate", width: 14 },
      { header: "Admin Remark", key: "adminRemark", width: 26 },
      { header: "Registered Date", key: "registeredAt", width: 14 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B2A4A" },
    };

    for (const r of rows) {
      sheet.addRow(r);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="GEOCON-2026-Registrations.xlsx"`,
      },
    });
  }

  const headers = [
    "Registration ID",
    "Participation",
    "Full Name",
    "Email",
    "Phone",
    "Institution",
    "Category",
    "City / Country",
    "Email Verified",
    "Status",
    "Abstract Title",
    "Focal Theme",
    "Authors",
    "Affiliations",
    "Corresponding Author",
    "Corresponding Author Email",
    "Mode",
    "Keywords",
    "Abstract",
    "Word Count",
    "Fee Due (INR)",
    "Amount Paid (INR)",
    "Transaction / UTR ID",
    "Paid Date",
    "Admin Remark",
    "Registered Date",
  ];

  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.registrationId,
        r.participation,
        r.name,
        r.email,
        r.phone,
        r.institution,
        r.category,
        r.cityCountry,
        r.verified,
        r.overallStatus,
        r.abstractTitle,
        r.focalTheme,
        r.authorsWithAffiliations,
        r.affiliations,
        r.correspondingAuthor,
        r.correspondingEmail,
        r.presentationMode,
        r.keywords,
        r.abstractBody,
        r.wordCount,
        r.feeDueInr,
        r.paymentAmountInr,
        r.transactionId,
        r.paidDate,
        r.adminRemark,
        r.registeredAt,
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const csvBody = "\uFEFF" + lines.join("\r\n");
  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      ...ADMIN_NO_STORE_HEADERS,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="GEOCON-2026-Registrations.csv"`,
    },
  });
}
