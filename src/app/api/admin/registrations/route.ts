import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess("registrations:read");
  if (access.error) return access.error;

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const status = (searchParams.get("status") || "ALL").toUpperCase();
  const category = (searchParams.get("category") || "ALL").toUpperCase();
  const mode = (searchParams.get("mode") || "ALL").toUpperCase();
  const participationType = (searchParams.get("participationType") || "ALL").toUpperCase();
  const invitationStatus = (searchParams.get("invitationStatus") || "ALL").toUpperCase();
  const includeDeleted = searchParams.get("includeDeleted") === "1";
  const onlyDeleted = searchParams.get("onlyDeleted") === "1";
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "15") || 15));

  const andClauses: Prisma.UserWhereInput[] = [{ role: "USER" }];

  if (onlyDeleted) {
    andClauses.push({ deletedAt: { not: null } });
  } else if (!includeDeleted) {
    andClauses.push({ deletedAt: null });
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

  if (invitationStatus === "SENT") {
    andClauses.push({ emailRecipients: { some: { status: "SENT" } } });
  } else if (invitationStatus === "NOT_SENT") {
    andClauses.push({ emailRecipients: { none: { status: "SENT" } } });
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

  if (search) {
    andClauses.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { institution: { contains: search, mode: "insensitive" } },
        { registrationCode: { contains: search, mode: "insensitive" } },
        { abstract: { is: { title: { contains: search, mode: "insensitive" } } } },
        { abstract: { is: { focalTheme: { contains: search, mode: "insensitive" } } } },
        { payment: { is: { transactionId: { contains: search, mode: "insensitive" } } } },
      ],
    });
  }

  const where: Prisma.UserWhereInput = { AND: andClauses };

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
        participationType: true,
        adminNote: true,
        feeDue: true,
        isVerified: true,
        disabledAt: true,
        deletedAt: true,
        lockedAt: true,
        lastLoginAt: true,
        registrationCode: true,
        receivedEmailSentAt: true,
        createdAt: true,
        abstract: true,
        payment: true,
        emailRecipients: {
          where: { status: "SENT", sentAt: { not: null } },
          orderBy: { sentAt: "desc" },
          take: 1,
          select: {
            sentAt: true,
            toEmail: true,
            campaign: { select: { segment: true, id: true } },
          },
        },
      },
    }),
    getSiteSettings(),
  ]);

  const items = itemsRaw.map((u) => {
    const currentCategoryFee = getFeeForCategory(u.category, settings.fees);
    const feeDue = u.feeDue ?? currentCategoryFee;
    const amountMismatch = Boolean(u.payment && u.payment.amount !== feeDue);
    const latestSent = u.emailRecipients[0];
    return {
      ...u,
      latestInvitation: latestSent?.sentAt
        ? {
            sentAt: latestSent.sentAt.toISOString(),
            toEmail: latestSent.toEmail,
            segment: latestSent.campaign.segment,
          }
        : null,
      expectedFee: feeDue,
      currentCategoryFee,
      amountMismatch,
    };
  });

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
