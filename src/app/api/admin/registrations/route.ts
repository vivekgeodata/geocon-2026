import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const status = (searchParams.get("status") || "ALL").toUpperCase();
  const category = (searchParams.get("category") || "ALL").toUpperCase();
  const mode = (searchParams.get("mode") || "ALL").toUpperCase();
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "12") || 12));

  const where: Prisma.UserWhereInput = {
    role: "USER",
  };

  if (category !== "ALL") {
    where.category = category;
  }

  if (mode === "ORAL" || mode === "POSTER") {
    where.abstract = { is: { mode } };
  }

  if (status === "NOT_SUBMITTED") {
    where.abstract = { is: null };
    where.payment = { is: null };
  } else if (status === "PAYMENT_PENDING") {
    where.abstract = mode === "ORAL" || mode === "POSTER" ? { is: { mode } } : { isNot: null };
    where.payment = { is: null };
  } else if (status === "PAYMENT_SUBMITTED") {
    where.abstract = { is: null };
    where.payment = { is: { status: "PENDING" } };
  } else if (status === "PENDING" || status === "UNDER_REVIEW") {
    where.abstract = mode === "ORAL" || mode === "POSTER" ? { is: { mode } } : { isNot: null };
    where.payment = { is: { status: "PENDING" } };
  } else if (status === "APPROVED" || status === "REJECTED") {
    where.payment = { is: { status } };
  }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { institution: { contains: search } },
      { registrationCode: { contains: search } },
      { abstract: { is: { title: { contains: search } } } },
      { payment: { is: { transactionId: { contains: search } } } },
    ];
  }

  const [total, itemsRaw, settings] = await Promise.all([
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
        isVerified: true,
        registrationCode: true,
        receivedEmailSentAt: true,
        createdAt: true,
        abstract: true,
        payment: true,
      },
    }),
    getSiteSettings(),
  ]);

  const items = itemsRaw.map((u) => ({
    ...u,
    expectedFee: getFeeForCategory(u.category, settings.fees),
  }));

  return NextResponse.json({
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
