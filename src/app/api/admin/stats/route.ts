import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("stats:read");
  if (access.error) return access.error;

  const activeUserWhere = { role: "USER" as const, deletedAt: null };

  const [
    totalUsers,
    verifiedUsers,
    disabledUsers,
    softDeletedUsers,
    totalAbstracts,
    abstractPathCount,
    delegatePathCount,
    undecidedPathCount,
    pendingVerifications,
    approved,
    approvedAbstract,
    approvedDelegate,
    rejected,
    byCategoryRows,
  ] = await Promise.all([
    prisma.user.count({ where: activeUserWhere }),
    prisma.user.count({ where: { ...activeUserWhere, isVerified: true } }),
    prisma.user.count({ where: { ...activeUserWhere, disabledAt: { not: null } } }),
    prisma.user.count({ where: { role: "USER", deletedAt: { not: null } } }),
    prisma.abstract.count({ where: { user: activeUserWhere } }),
    prisma.user.count({ where: { ...activeUserWhere, participationType: "ABSTRACT" } }),
    prisma.user.count({ where: { ...activeUserWhere, participationType: "DELEGATE" } }),
    prisma.user.count({ where: { ...activeUserWhere, participationType: null } }),
    prisma.payment.count({
      where: {
        status: "PENDING",
        user: {
          ...activeUserWhere,
          OR: [{ participationType: "DELEGATE" }, { abstract: { isNot: null } }],
        },
      },
    }),
    prisma.payment.count({ where: { status: "APPROVED", user: activeUserWhere } }),
    prisma.payment.count({
      where: { status: "APPROVED", user: { ...activeUserWhere, participationType: "ABSTRACT" } },
    }),
    prisma.payment.count({
      where: { status: "APPROVED", user: { ...activeUserWhere, participationType: "DELEGATE" } },
    }),
    prisma.payment.count({ where: { status: "REJECTED", user: activeUserWhere } }),
    prisma.user.groupBy({
      by: ["category"],
      where: activeUserWhere,
      _count: { category: true },
    }),
  ]);

  const byCategory: Record<string, number> = {
    FACULTY_SCIENTIST: 0,
    POST_DOC: 0,
    RESEARCH_SCHOLAR: 0,
    STUDENT: 0,
  };
  for (const row of byCategoryRows) {
    byCategory[row.category] = row._count.category;
  }

  return NextResponse.json(
    {
      totalUsers,
      verifiedUsers,
      disabledUsers,
      softDeletedUsers,
      totalAbstracts,
      byParticipationType: {
        ABSTRACT: abstractPathCount,
        DELEGATE: delegatePathCount,
        UNDECIDED: undecidedPathCount,
      },
      approvedByType: {
        ABSTRACT: approvedAbstract,
        DELEGATE: approvedDelegate,
      },
      pendingVerifications,
      approved,
      rejected,
      byCategory,
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
