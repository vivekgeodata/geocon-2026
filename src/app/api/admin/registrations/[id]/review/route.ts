import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { generateRegistrationCode } from "@/lib/crypto";
import { sendPaymentReviewEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { adminReviewSchema } from "@/lib/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = adminReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { payment: true },
    });

    if (!user || user.role !== "USER") {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }

    if (!user.payment) {
      return NextResponse.json(
        { error: "This participant has not submitted payment details yet." },
        { status: 400 }
      );
    }

    const { action, adminRemark } = parsed.data;
    const registrationCode =
      action === "APPROVED"
        ? user.registrationCode || generateRegistrationCode(user.id)
        : user.registrationCode;

    const [updatedUser, updatedPayment] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          registrationCode,
          // Rejection unlocks the registration so the participant can correct and resubmit;
          // Approval ensures the registration remains locked. receivedEmailSentAt is preserved.
          lockedAt: action === "REJECTED" ? null : user.lockedAt || new Date(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          registrationCode: true,
        },
      }),
      prisma.payment.update({
        where: { userId: user.id },
        data: {
          status: action,
          adminRemark: adminRemark?.trim() || null,
          reviewedAt: new Date(),
          reviewedBy: admin.email,
        },
      }),
    ]);

    try {
      await sendPaymentReviewEmail(
        updatedUser.email,
        updatedUser.name,
        action,
        updatedUser.registrationCode,
        updatedPayment.adminRemark
      );
    } catch (mailErr) {
      console.error("Review email notification warning:", mailErr);
    }

    return NextResponse.json({
      message: `Registration ${action.toLowerCase()} and notification sent to ${updatedUser.email}.`,
      registrationCode: updatedUser.registrationCode,
      payment: updatedPayment,
    });
  } catch (error) {
    console.error("Admin review error:", error);
    return NextResponse.json({ error: "Failed to review registration" }, { status: 500 });
  }
}
