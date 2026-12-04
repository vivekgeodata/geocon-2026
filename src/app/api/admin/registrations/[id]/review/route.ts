import { NextRequest } from "next/server";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { generateRegistrationCode } from "@/lib/crypto";
import { sendPaymentReviewEmail } from "@/lib/email";
import { adminReviewSchema } from "@/lib/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let mailContext: {
    email: string;
    name: string;
    action: "APPROVED" | "REJECTED";
    registrationCode: string | null;
    remark: string | null;
    participationType: "ABSTRACT" | "DELEGATE" | null;
  } | null = null;

  const response = await runAdminMutation(
    request,
    {
      permission: "registrations:review",
      schema: adminReviewSchema,
    },
    async ({ admin, input, tx }) => {
      const user = await tx.user.findUnique({
        where: { id },
        include: { payment: true },
      });

      if (!user || user.role !== "USER" || user.deletedAt !== null) {
        throw new AdminMutationError("Participant not found", 404);
      }

      if (!user.payment) {
        throw new AdminMutationError(
          "This participant has not submitted payment details yet.",
          400
        );
      }

      const { action, adminRemark } = input;
      const registrationCode =
        action === "APPROVED"
          ? user.registrationCode || generateRegistrationCode(user.id)
          : user.registrationCode;

      const beforePayment = user.payment;
      const nextLockedAt =
        action === "REJECTED"
          ? null
          : action === "PENDING"
            ? user.lockedAt
            : user.lockedAt || new Date();

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          registrationCode,
          lockedAt: nextLockedAt,
        },
        select: {
          id: true,
          name: true,
          email: true,
          registrationCode: true,
          participationType: true,
        },
      });

      const updatedPayment = await tx.payment.update({
        where: { userId: user.id },
        data: {
          status: action,
          adminRemark: adminRemark?.trim() || null,
          reviewedAt: action === "PENDING" ? null : new Date(),
          reviewedBy: action === "PENDING" ? null : admin.email,
        },
      });

      if (action === "APPROVED" || action === "REJECTED") {
        mailContext = {
          email: updatedUser.email,
          name: updatedUser.name,
          action,
          registrationCode: updatedUser.registrationCode,
          remark: updatedPayment.adminRemark,
          participationType: updatedUser.participationType,
        };
      }

      return {
        result: {
          message:
            action === "PENDING"
              ? `Payment status reverted to pending for ${updatedUser.email}.`
              : `Registration ${action.toLowerCase()} and notification sent to ${updatedUser.email}.`,
          registrationCode: updatedUser.registrationCode,
          payment: updatedPayment,
        },
        audit: {
          action: `PAYMENT_${action}`,
          entityType: "Registration",
          entityId: user.id,
          summary: `Set payment status to ${action} for ${updatedUser.email}`,
          before: {
            status: beforePayment.status,
            adminRemark: beforePayment.adminRemark,
            lockedAt: user.lockedAt,
          },
          after: {
            status: updatedPayment.status,
            adminRemark: updatedPayment.adminRemark,
            lockedAt: nextLockedAt,
          },
        },
      };
    }
  );

  if (response.ok && mailContext) {
    const mc = mailContext as {
      email: string;
      name: string;
      action: "APPROVED" | "REJECTED";
      registrationCode: string | null;
      remark: string | null;
      participationType: "ABSTRACT" | "DELEGATE" | null;
    };
    try {
      await sendPaymentReviewEmail(
        mc.email,
        mc.name,
        mc.action,
        mc.registrationCode,
        mc.remark,
        mc.participationType
      );
    } catch (mailErr) {
      console.error("Review email notification warning:", mailErr);
    }
  }

  return response;
}
