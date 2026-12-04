import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("audit:read");
  if (access.error) return access.error;

  const { searchParams } = new URL(request.url);
  const action = (searchParams.get("action") || "ALL").trim();
  const entityType = (searchParams.get("entityType") || "ALL").trim();
  const search = (searchParams.get("search") || "").trim();
  const from = searchParams.get("from")?.trim() || "";
  const to = searchParams.get("to")?.trim() || "";
  const format = (searchParams.get("format") || "json").toLowerCase();
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

  const andClauses: Prisma.AuditLogWhereInput[] = [];

  if (action && action !== "ALL") {
    andClauses.push({ action });
  }
  if (entityType && entityType !== "ALL") {
    andClauses.push({ entityType });
  }
  if (search) {
    andClauses.push({
      OR: [
        { adminEmail: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
        { action: { contains: search, mode: "insensitive" } },
        { entityId: { contains: search, mode: "insensitive" } },
      ],
    });
  }
  if (from && !Number.isNaN(Date.parse(from))) {
    andClauses.push({ createdAt: { gte: new Date(`${from}T00:00:00+05:30`) } });
  }
  if (to && !Number.isNaN(Date.parse(to))) {
    andClauses.push({ createdAt: { lte: new Date(`${to}T23:59:59+05:30`) } });
  }

  const where: Prisma.AuditLogWhereInput = andClauses.length > 0 ? { AND: andClauses } : {};

  if (format === "csv") {
    const rows = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 2000,
    });

    const headers = [
      "Timestamp (ISO)",
      "Admin Email",
      "Admin ID",
      "Action",
      "Entity Type",
      "Entity ID",
      "Summary",
      "IP",
    ];
    const lines = [
      headers.map(csvCell).join(","),
      ...rows.map((r) =>
        [
          r.createdAt.toISOString(),
          r.adminEmail || "",
          r.adminId,
          r.action,
          r.entityType,
          r.entityId,
          r.summary,
          r.ip || "",
        ]
          .map(csvCell)
          .join(",")
      ),
    ];

    return new NextResponse("\uFEFF" + lines.join("\r\n"), {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="GEOCON-2026-Audit-Log.csv"`,
      },
    });
  }

  const [total, items, distinctActions, distinctEntities] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
    prisma.auditLog.findMany({
      distinct: ["entityType"],
      select: { entityType: true },
      orderBy: { entityType: "asc" },
    }),
  ]);

  return NextResponse.json(
    {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      filterOptions: {
        actions: distinctActions.map((a) => a.action),
        entityTypes: distinctEntities.map((e) => e.entityType),
      },
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
