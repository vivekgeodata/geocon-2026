import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("users:read");
  if (access.error) return access.error;

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const verified = (searchParams.get("verified") || "ALL").toUpperCase();
  const accountState = (searchParams.get("state") || "ACTIVE").toUpperCase();
  const participationType = (searchParams.get("participationType") || "ALL").toUpperCase();
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "15") || 15));

  const now = new Date();
  const andClauses: Prisma.UserWhereInput[] = [{ role: "USER" }];

  if (accountState === "DELETED") {
    andClauses.push({ deletedAt: { not: null } });
  } else if (accountState === "DISABLED") {
    andClauses.push({ deletedAt: null, disabledAt: { not: null } });
  } else if (accountState === "LOCKED") {
    andClauses.push({ deletedAt: null, lockedUntil: { gt: now } });
  } else if (accountState === "ALL") {
    // all participant accounts
  } else {
    // ACTIVE (default): not soft-deleted
    andClauses.push({ deletedAt: null });
  }

  if (verified === "VERIFIED") {
    andClauses.push({ isVerified: true });
  } else if (verified === "UNVERIFIED") {
    andClauses.push({ isVerified: false });
  }

  if (participationType === "ABSTRACT") {
    andClauses.push({ participationType: "ABSTRACT" });
  } else if (participationType === "DELEGATE") {
    andClauses.push({ participationType: "DELEGATE" });
  } else if (participationType === "UNDECIDED") {
    andClauses.push({ participationType: null });
  }

  if (search) {
    andClauses.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { institution: { contains: search, mode: "insensitive" } },
        { registrationCode: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  const where: Prisma.UserWhereInput = { AND: andClauses };

  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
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
        isVerified: true,
        disabledAt: true,
        mustChangePassword: true,
        lastLoginAt: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        deletedAt: true,
        lockedAt: true,
        registrationCode: true,
        tokenVersion: true,
        createdAt: true,
        abstract: { select: { id: true, mode: true, title: true } },
        payment: { select: { id: true, status: true, amount: true, transactionId: true } },
      },
    }),
  ]);

  return NextResponse.json(
    {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
