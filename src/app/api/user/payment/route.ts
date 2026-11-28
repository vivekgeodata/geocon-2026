import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";
import { trySendSubmissionReceivedEmail } from "@/lib/submission-email";
import { paymentSchema } from "@/lib/validators";

const DUPLICATE_TX_MESSAGE =
  "This transaction ID has already been used. Please check and re-enter.";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const [userRecord, existingPayment, existingAbstract] = await Promise.all([
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { lockedAt: true, registrationCode: true },
      }),
      prisma.payment.findUnique({ where: { userId: sessionUser.id } }),
      prisma.abstract.findUnique({ where: { userId: sessionUser.id }, select: { id: true } }),
    ]);

    if (
      userRecord?.lockedAt ||
      existingPayment?.status === "APPROVED" ||
      (existingAbstract && existingPayment && existingPayment.status !== "REJECTED")
    ) {
      return NextResponse.json(
        {
          error:
            "Your registration is locked because both your abstract and payment details have already been submitted.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = paymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid payment details" },
        { status: 400 }
      );
    }

    const settings = await getSiteSettings();
    const expectedFee = getFeeForCategory(sessionUser.category, settings.fees);
    const amountPaid = expectedFee;

    const duplicate = await prisma.payment.findFirst({
      where: {
        transactionId: { equals: parsed.data.transactionId, mode: "insensitive" },
        userId: { not: sessionUser.id },
      },
      select: { id: true },
    });

    if (duplicate) {
      return NextResponse.json({ error: DUPLICATE_TX_MESSAGE }, { status: 409 });
    }

    const payment = await prisma.payment.upsert({
      where: { userId: sessionUser.id },
      update: {
        amount: amountPaid,
        transactionId: parsed.data.transactionId,
        paidDate: new Date(`${parsed.data.paidDate}T00:00:00+05:30`),
        status: "PENDING",
        adminRemark: null,
        reviewedAt: null,
        reviewedBy: null,
      },
      create: {
        userId: sessionUser.id,
        amount: amountPaid,
        transactionId: parsed.data.transactionId,
        paidDate: new Date(`${parsed.data.paidDate}T00:00:00+05:30`),
        status: "PENDING",
      },
    });

    await trySendSubmissionReceivedEmail(sessionUser.id);

    const refreshedUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { registrationCode: true, lockedAt: true, abstract: { select: { id: true } } },
    });

    return NextResponse.json(
      {
        message: "Payment details submitted successfully.",
        payment,
        registrationCode: refreshedUser?.registrationCode ?? sessionUser.registrationCode,
        hasAbstract: Boolean(refreshedUser?.abstract),
        lockedAt: refreshedUser?.lockedAt ?? null,
        submittedAt: payment.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({ error: DUPLICATE_TX_MESSAGE }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : "Failed to save payment details";
    console.error("Payment submission error:", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
