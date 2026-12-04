import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import type { ParticipationTypeValue } from "@/config/site";
import { getAuthenticatedParticipant } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getLockedMessageForType, isRegistrationLocked } from "@/lib/registration";
import {
  getDelegateRegistrationAvailability,
  getFeeForCategory,
  getSiteSettings,
} from "@/lib/settings";
import { trySendSubmissionReceivedEmail } from "@/lib/submission-email";
import { paymentSchema } from "@/lib/validators";

const DUPLICATE_TX_MESSAGE =
  "This transaction ID has already been used. Please check and re-enter.";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionUser = await getAuthenticatedParticipant();
  if (!sessionUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const [settings, userRecord, existingPayment, existingAbstract] = await Promise.all([
      getSiteSettings(),
      prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: {
          lockedAt: true,
          registrationCode: true,
          participationType: true,
          feeDue: true,
        },
      }),
      prisma.payment.findUnique({ where: { userId: sessionUser.id } }),
      prisma.abstract.findUnique({ where: { userId: sessionUser.id }, select: { id: true } }),
    ]);

    if (!userRecord) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const effectiveType: ParticipationTypeValue | null = existingAbstract
      ? "ABSTRACT"
      : userRecord.participationType;

    if (!effectiveType) {
      return NextResponse.json(
        {
          error:
            "Please choose whether you wish to submit an abstract or register without an abstract before submitting payment details.",
        },
        { status: 400 }
      );
    }

    if (
      isRegistrationLocked({
        participationType: effectiveType,
        lockedAt: userRecord.lockedAt,
        hasAbstract: Boolean(existingAbstract),
        paymentStatus: existingPayment?.status,
      })
    ) {
      return NextResponse.json(
        {
          error: getLockedMessageForType(effectiveType, Boolean(existingAbstract)),
        },
        { status: 403 }
      );
    }

    if (effectiveType === "DELEGATE" && !existingPayment) {
      const avail = getDelegateRegistrationAvailability(settings);
      if (!avail.open) {
        return NextResponse.json(
          { error: avail.reason || "Delegate registration is closed." },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const parsed = paymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid payment details" },
        { status: 400 }
      );
    }

    // Fee snapshot: keep existing snapshotted feeDue on resubmission if already set for same category;
    // otherwise snapshot current category fee when payment details are submitted.
    const expectedFee = getFeeForCategory(sessionUser.category, settings.fees);
    const amountPaid = userRecord.feeDue ?? expectedFee;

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

    const [payment] = await prisma.$transaction([
      prisma.payment.upsert({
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
      }),
      prisma.user.update({
        where: { id: sessionUser.id },
        data: {
          participationType: effectiveType,
          feeDue: amountPaid,
        },
      }),
    ]);

    await trySendSubmissionReceivedEmail(sessionUser.id);

    const refreshedUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        registrationCode: true,
        lockedAt: true,
        participationType: true,
        abstract: { select: { id: true } },
      },
    });

    return NextResponse.json(
      {
        message: "Payment details submitted successfully.",
        payment,
        participationType: refreshedUser?.participationType ?? effectiveType,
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
