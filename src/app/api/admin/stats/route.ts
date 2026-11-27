import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const [
    totalUsers,
    verifiedUsers,
    totalAbstracts,
    pendingVerifications,
    approved,
    rejected,
    byCategoryRows,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.user.count({ where: { role: "USER", isVerified: true } }),
    prisma.abstract.count({ where: { user: { role: "USER" } } }),
    prisma.payment.count({
      where: {
        status: "PENDING",
        user: { role: "USER", abstract: { isNot: null } },
      },
    }),
    prisma.payment.count({ where: { status: "APPROVED", user: { role: "USER" } } }),
    prisma.payment.count({ where: { status: "REJECTED", user: { role: "USER" } } }),
    prisma.user.groupBy({
      by: ["category"],
      where: { role: "USER" },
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

  return NextResponse.json({
    totalUsers,
    verifiedUsers,
    totalAbstracts,
    pendingVerifications,
    approved,
    rejected,
    byCategory,
  });
}
