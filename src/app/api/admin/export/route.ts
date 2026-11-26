import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { CATEGORY_LABELS } from "@/data/conference";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const format = (new URL(request.url).searchParams.get("format") || "csv").toLowerCase();

  const [users, settings] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      include: {
        abstract: true,
        payment: true,
      },
    }),
    getSiteSettings(),
  ]);

  const rows = users.map((u) => {
    const feeDue = getFeeForCategory(u.category, settings.fees);
    let statusLabel = "Not Submitted";
    if (u.payment) {
      statusLabel =
        u.payment.status === "PENDING"
          ? u.abstract
            ? "Under Review"
            : "Payment Submitted"
          : u.payment.status;
    } else if (u.abstract) {
      statusLabel = "Payment Pending";
    }
    return {
      registrationId: u.registrationCode || "-",
      name: u.name,
      email: u.email,
      phone: u.phone,
      institution: u.institution,
      category: CATEGORY_LABELS[u.category] || u.category,
      cityCountry: u.cityCountry || "-",
      verified: u.isVerified ? "Yes" : "No",
      overallStatus: statusLabel,
      abstractTitle: u.abstract?.title || "-",
      abstractAuthors: u.abstract?.authors || "-",
      presentingEmail: u.abstract?.presentingEmail || "-",
      presentationMode: u.abstract?.mode || "-",
      wordCount: u.abstract?.wordCount ?? "-",
      feeDueInr: feeDue,
      paymentAmountInr: u.payment?.amount ?? "-",
      transactionId: u.payment?.transactionId || "-",
      paidDate: u.payment?.paidDate ? u.payment.paidDate.toISOString().slice(0, 10) : "-",
      adminRemark: u.payment?.adminRemark || "-",
      registeredAt: u.createdAt.toISOString().slice(0, 10),
    };
  });

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("GEOCON-2026 Registrations");

    sheet.columns = [
      { header: "Registration ID", key: "registrationId", width: 18 },
      { header: "Full Name", key: "name", width: 24 },
      { header: "Email", key: "email", width: 28 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "Institution", key: "institution", width: 30 },
      { header: "Category", key: "category", width: 26 },
      { header: "City / Country", key: "cityCountry", width: 18 },
      { header: "Email Verified", key: "verified", width: 14 },
      { header: "Status", key: "overallStatus", width: 18 },
      { header: "Abstract Title", key: "abstractTitle", width: 38 },
      { header: "Authors", key: "abstractAuthors", width: 32 },
      { header: "Presenting Email", key: "presentingEmail", width: 26 },
      { header: "Mode", key: "presentationMode", width: 12 },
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
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="GEOCON-2026-Registrations.xlsx"`,
      },
    });
  }

  const headers = [
    "Registration ID",
    "Full Name",
    "Email",
    "Phone",
    "Institution",
    "Category",
    "City / Country",
    "Email Verified",
    "Status",
    "Abstract Title",
    "Authors",
    "Presenting Email",
    "Mode",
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
        r.name,
        r.email,
        r.phone,
        r.institution,
        r.category,
        r.cityCountry,
        r.verified,
        r.overallStatus,
        r.abstractTitle,
        r.abstractAuthors,
        r.presentingEmail,
        r.presentationMode,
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
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="GEOCON-2026-Registrations.csv"`,
    },
  });
}
