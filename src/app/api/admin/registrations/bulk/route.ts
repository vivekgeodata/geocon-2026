import { NextRequest } from "next/server";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { generateRegistrationCode } from "@/lib/crypto";
import { sendPaymentReviewEmail } from "@/lib/email";
import { adminBulkReviewSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const emailQueue: Array<{
    email: string;
    name: string;
    action: "APPROVED" | "REJECTED";
    registrationCode: string | null;
    remark: string | null;
    participationType: "ABSTRACT" | "DELEGATE" | null;
  }> = [];

  const response = await runAdminMutation(
    request,
    {
      permission: "registrations:bulk_review",
      requireStepUp: true,
      schema: adminBulkReviewSchema,
    },
    async ({ admin, input, tx }) => {
      const users = await tx.user.findMany({
        where: {
          id: { in: input.userIds },
          role: "USER",
          deletedAt: null,
        },
        include: { payment: true },
      });

      const eligible = users.filter((u) => Boolean(u.payment));
      if (eligible.length === 0) {
        throw new AdminMutationError(
          "None of the selected registrations have payment details submitted yet.",
          400
        );
      }

      const now = new Date();
      const remarkText = input.adminRemark?.trim() || null;
      const auditEntries = [];

      for (const user of eligible) {
        const regCode =
          input.action === "APPROVED"
            ? user.registrationCode || generateRegistrationCode(user.id)
            : user.registrationCode;

        const beforePayment = user.payment;

        await tx.user.update({
          where: { id: user.id },
          data: {
            registrationCode: regCode,
            lockedAt: input.action === "REJECTED" ? null : user.lockedAt || now,
          },
        });

        await tx.payment.update({
          where: { userId: user.id },
          data: {
            status: input.action,
            adminRemark: remarkText,
            reviewedAt: now,
            reviewedBy: admin.email,
          },
        });

        emailQueue.push({
          email: user.email,
          name: user.name,
          action: input.action,
          registrationCode: regCode,
          remark: remarkText,
          participationType: user.participationType,
        });

        auditEntries.push({
          action: `BULK_PAYMENT_${input.action}`,
          entityType: "Registration",
          entityId: user.id,
          summary: `Bulk ${input.action.toLowerCase()} registration for ${user.email}`,
          before: {
            status: beforePayment?.status,
            adminRemark: beforePayment?.adminRemark,
            lockedAt: user.lockedAt,
          },
          after: {
            status: input.action,
            adminRemark: remarkText,
            lockedAt: input.action === "REJECTED" ? null : user.lockedAt || now,
          },
        });
      }

      return {
        result: {
          message: `${eligible.length} registration(s) marked as ${input.action.toLowerCase()}.`,
          processedCount: eligible.length,
          skippedCount: users.length - eligible.length,
        },
        audit: auditEntries,
      };
    }
  );

  if (response.ok) {
    for (const item of emailQueue) {
      try {
        await sendPaymentReviewEmail(
          item.email,
          item.name,
          item.action,
          item.registrationCode,
          item.remark,
          item.participationType
        );
      } catch (mailErr) {
        console.error("Bulk review email warning:", mailErr);
      }
    }
  }

  return response;
}
