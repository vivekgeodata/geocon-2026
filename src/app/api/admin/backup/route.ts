import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { hasValidStepUp } from "@/lib/auth";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("backup:read_export");
  if (access.error) return access.error;
  const admin = access.admin!;

  const stepUpOk = await hasValidStepUp(admin);
  if (!stepUpOk) {
    return NextResponse.json(
      {
        error: "Please re-enter your administrator password before exporting a full backup.",
        code: "STEP_UP_REQUIRED",
      },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const format = (new URL(request.url).searchParams.get("format") || "json").toLowerCase();
  const stamp = new Date().toISOString().slice(0, 10);

  // Strictly exclude passwordHash, otpHash, jti, and secrets across all queried models.
  const [users, abstracts, payments, siteSettings, auditLogs] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        institution: true,
        category: true,
        cityCountry: true,
        role: true,
        participationType: true,
        adminNote: true,
        feeDue: true,
        isVerified: true,
        disabledAt: true,
        mustChangePassword: true,
        lastLoginAt: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        deletedAt: true,
        deletedBy: true,
        registrationCode: true,
        receivedEmailSentAt: true,
        lockedAt: true,
        tokenVersion: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.abstract.findMany({
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        userId: true,
        title: true,
        focalTheme: true,
        authors: true,
        affiliations: true,
        keywords: true,
        legacyAuthorsText: true,
        correspondingEmail: true,
        mode: true,
        body: true,
        wordCount: true,
        editedByAdminId: true,
        editedByAdminAt: true,
        submittedAt: true,
        updatedAt: true,
      },
    }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userId: true,
        amount: true,
        transactionId: true,
        paidDate: true,
        status: true,
        adminRemark: true,
        reviewedAt: true,
        reviewedBy: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.siteSettings.findMany({
      select: {
        id: true,
        fees: true,
        deadline: true,
        registrationOpen: true,
        registrationDeadline: true,
        importantDates: true,
        updatedAt: true,
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 5000,
      select: {
        id: true,
        adminId: true,
        adminEmail: true,
        action: true,
        entityType: true,
        entityId: true,
        summary: true,
        before: true,
        after: true,
        ip: true,
        createdAt: true,
      },
    }),
  ]);

  await prisma.auditLog.create({
    data: {
      adminId: admin.id,
      adminEmail: admin.email,
      action: "FULL_BACKUP_EXPORT",
      entityType: "Database",
      entityId: "backup",
      summary: `Exported sanitized database backup (${format.toUpperCase()})`,
      after: {
        format,
        counts: {
          users: users.length,
          abstracts: abstracts.length,
          payments: payments.length,
          auditLogs: auditLogs.length,
        },
      },
      ip: getClientIp(request),
      userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
    },
  });

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();

    const styleHeader = (sheet: ExcelJS.Worksheet) => {
      const row = sheet.getRow(1);
      row.font = { bold: true, color: { argb: "FFFFFFFF" } };
      row.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF0B2A4A" },
      };
    };

    const userSheet = workbook.addWorksheet("Users");
    userSheet.columns = [
      { header: "ID", key: "id", width: 26 },
      { header: "Reg Code", key: "registrationCode", width: 18 },
      { header: "Role", key: "role", width: 14 },
      { header: "Path", key: "participationType", width: 12 },
      { header: "Name", key: "name", width: 24 },
      { header: "Email", key: "email", width: 28 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "Institution", key: "institution", width: 28 },
      { header: "Category", key: "category", width: 20 },
      { header: "City / Country", key: "cityCountry", width: 18 },
      { header: "Verified", key: "isVerified", width: 10 },
      { header: "Disabled At", key: "disabledAt", width: 22 },
      { header: "Deleted At", key: "deletedAt", width: 22 },
      { header: "Locked At", key: "lockedAt", width: 22 },
      { header: "Fee Due", key: "feeDue", width: 10 },
      { header: "Admin Note", key: "adminNote", width: 32 },
      { header: "Last Login", key: "lastLoginAt", width: 22 },
      { header: "Created At", key: "createdAt", width: 22 },
    ];
    styleHeader(userSheet);
    users.forEach((u) => {
      userSheet.addRow({
        ...u,
        disabledAt: u.disabledAt?.toISOString() || "",
        deletedAt: u.deletedAt?.toISOString() || "",
        lockedAt: u.lockedAt?.toISOString() || "",
        lastLoginAt: u.lastLoginAt?.toISOString() || "",
        createdAt: u.createdAt.toISOString(),
      });
    });

    const absSheet = workbook.addWorksheet("Abstracts");
    absSheet.columns = [
      { header: "ID", key: "id", width: 26 },
      { header: "User ID", key: "userId", width: 26 },
      { header: "Mode", key: "mode", width: 10 },
      { header: "Title", key: "title", width: 42 },
      { header: "Focal Theme", key: "focalThemeText", width: 36 },
      { header: "Authors JSON", key: "authorsJson", width: 42 },
      { header: "Affiliations JSON", key: "affiliationsJson", width: 42 },
      { header: "Keywords", key: "keywordsText", width: 28 },
      { header: "Corresponding Email", key: "correspondingEmail", width: 26 },
      { header: "Words", key: "wordCount", width: 10 },
      { header: "Body", key: "body", width: 60 },
      { header: "Submitted At", key: "submittedAt", width: 22 },
    ];
    styleHeader(absSheet);
    abstracts.forEach((a) => {
      absSheet.addRow({
        ...a,
        focalThemeText: a.focalTheme || "nil",
        authorsJson: JSON.stringify(a.authors),
        affiliationsJson: JSON.stringify(a.affiliations),
        keywordsText: a.keywords.join(", "),
        submittedAt: a.submittedAt.toISOString(),
      });
    });

    const paySheet = workbook.addWorksheet("Payments");
    paySheet.columns = [
      { header: "ID", key: "id", width: 26 },
      { header: "User ID", key: "userId", width: 26 },
      { header: "Amount", key: "amount", width: 12 },
      { header: "Transaction ID", key: "transactionId", width: 24 },
      { header: "Paid Date", key: "paidDate", width: 14 },
      { header: "Status", key: "status", width: 14 },
      { header: "Admin Remark", key: "adminRemark", width: 32 },
      { header: "Reviewed By", key: "reviewedBy", width: 26 },
      { header: "Reviewed At", key: "reviewedAt", width: 22 },
    ];
    styleHeader(paySheet);
    payments.forEach((p) => {
      paySheet.addRow({
        ...p,
        paidDate: p.paidDate.toISOString().slice(0, 10),
        reviewedAt: p.reviewedAt?.toISOString() || "",
      });
    });

    const settingsSheet = workbook.addWorksheet("Settings");
    settingsSheet.columns = [
      { header: "ID", key: "id", width: 14 },
      { header: "Delegate Open", key: "registrationOpen", width: 14 },
      { header: "Abstract Deadline", key: "deadline", width: 24 },
      { header: "Delegate Deadline", key: "registrationDeadline", width: 24 },
      { header: "Fees JSON", key: "fees", width: 42 },
      { header: "Important Dates JSON", key: "importantDates", width: 55 },
    ];
    styleHeader(settingsSheet);
    siteSettings.forEach((s) => {
      settingsSheet.addRow({
        ...s,
        deadline: s.deadline.toISOString(),
        registrationDeadline: s.registrationDeadline?.toISOString() || "",
      });
    });

    const auditSheet = workbook.addWorksheet("AuditLogs");
    auditSheet.columns = [
      { header: "Time", key: "createdAt", width: 24 },
      { header: "Admin Email", key: "adminEmail", width: 26 },
      { header: "Action", key: "action", width: 26 },
      { header: "Entity", key: "entityType", width: 16 },
      { header: "Entity ID", key: "entityId", width: 26 },
      { header: "Summary", key: "summary", width: 48 },
      { header: "IP", key: "ip", width: 18 },
    ];
    styleHeader(auditSheet);
    auditLogs.forEach((l) => {
      auditSheet.addRow({
        ...l,
        createdAt: l.createdAt.toISOString(),
      });
    });

    const buf = await workbook.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buf), {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="GEOCON-2026-Full-Backup-${stamp}.xlsx"`,
      },
    });
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    exportedBy: admin.email,
    note: "Sanitized backup — password hashes, OTP hashes, JWTs, and reset secrets excluded.",
    counts: {
      users: users.length,
      abstracts: abstracts.length,
      payments: payments.length,
      siteSettings: siteSettings.length,
      auditLogs: auditLogs.length,
    },
    users,
    abstracts,
    payments,
    siteSettings,
    auditLogs,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      ...ADMIN_NO_STORE_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="GEOCON-2026-Backup-${stamp}.json"`,
    },
  });
}
