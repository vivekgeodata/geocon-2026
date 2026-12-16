import { NextRequest, NextResponse } from "next/server";
import { hasValidStepUp } from "@/lib/auth";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { sendPaymentReviewEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";
import {
  adminRegistrationActionSchema,
  adminRegistrationEditSchema,
} from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess("registrations:read");
  if (access.error) return access.error;

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json(
      { error: "Invalid registration identifier" },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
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
        adminNote: true,
        feeDue: true,
        isVerified: true,
        disabledAt: true,
        mustChangePassword: true,
        lastLoginAt: true,
        deletedAt: true,
        lockedAt: true,
        receivedEmailSentAt: true,
        registrationCode: true,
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

  if (!user || user.role !== "USER") {
    return NextResponse.json(
      { error: "Participant not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const currentCategoryFee = getFeeForCategory(user.category, settings.fees);
  const feeDue = user.feeDue ?? currentCategoryFee;
  const latestSent = user.emailRecipients[0];

  return NextResponse.json(
    {
      user: {
        ...user,
        latestInvitation: latestSent?.sentAt
          ? {
              sentAt: latestSent.sentAt.toISOString(),
              toEmail: latestSent.toEmail,
              segment: latestSent.campaign.segment,
            }
          : null,
      },
      expectedFee: feeDue,
      currentCategoryFee,
      amountMismatch: Boolean(user.payment && user.payment.amount !== feeDue),
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  return runAdminMutation(
    request,
    {
      permission: "registrations:edit",
      schema: adminRegistrationEditSchema,
    },
    async ({ admin, input, tx }) => {
      const existing = await tx.user.findUnique({
        where: { id },
        include: { abstract: true, payment: true },
      });

      if (!existing || existing.role !== "USER") {
        throw new AdminMutationError("Participant not found", 404);
      }

      if (input.participationType === "DELEGATE" && existing.abstract) {
        throw new AdminMutationError(
          "Cannot set path to Delegate (No Abstract) while an abstract exists for this registration.",
          400
        );
      }

      let updatedPayment = existing.payment;
      if (input.payment) {
        const duplicate = await tx.payment.findFirst({
          where: {
            transactionId: { equals: input.payment.transactionId, mode: "insensitive" },
            userId: { not: existing.id },
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new AdminMutationError(
            "This transaction ID is already assigned to another registration.",
            409
          );
        }

        updatedPayment = await tx.payment.upsert({
          where: { userId: existing.id },
          update: {
            transactionId: input.payment.transactionId,
            paidDate: new Date(`${input.payment.paidDate}T00:00:00+05:30`),
            amount: input.payment.amount,
            status: input.payment.status,
            adminRemark: input.payment.adminRemark?.trim() || null,
            reviewedAt: input.payment.status === "PENDING" ? null : new Date(),
            reviewedBy: input.payment.status === "PENDING" ? null : admin.email,
          },
          create: {
            userId: existing.id,
            transactionId: input.payment.transactionId,
            paidDate: new Date(`${input.payment.paidDate}T00:00:00+05:30`),
            amount: input.payment.amount,
            status: input.payment.status,
            adminRemark: input.payment.adminRemark?.trim() || null,
            reviewedAt: input.payment.status === "PENDING" ? null : new Date(),
            reviewedBy: input.payment.status === "PENDING" ? null : admin.email,
          },
        });
      }

      const updatedUser = await tx.user.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          phone: input.phone,
          institution: input.institution,
          category: input.category,
          cityCountry: input.cityCountry,
          participationType: input.participationType,
          adminNote: input.adminNote === undefined ? existing.adminNote : input.adminNote || null,
          ...(input.payment ? { feeDue: input.payment.amount } : {}),
        },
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
          lockedAt: true,
        },
      });

      return {
        result: {
          message: "Registration updated successfully.",
          user: updatedUser,
          payment: updatedPayment,
        },
        audit: {
          action: "REGISTRATION_UPDATED",
          entityType: "Registration",
          entityId: existing.id,
          summary: `Updated registration record for ${existing.email}`,
          before: {
            name: existing.name,
            phone: existing.phone,
            institution: existing.institution,
            category: existing.category,
            cityCountry: existing.cityCountry,
            participationType: existing.participationType,
            adminNote: existing.adminNote,
            feeDue: existing.feeDue,
            payment: existing.payment,
          },
          after: {
            ...updatedUser,
            payment: updatedPayment,
          },
        },
      };
    }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let resendPayload: {
    email: string;
    name: string;
    status: "APPROVED" | "REJECTED";
    registrationCode: string | null;
    remark: string | null;
    participationType: "ABSTRACT" | "DELEGATE" | null;
  } | null = null;

  const res = await runAdminMutation(
    request,
    {
      permission: "registrations:lock",
      schema: adminRegistrationActionSchema,
    },
    async ({ admin, input, tx }) => {
      if (input.action === "SOFT_DELETE") {
        const ok = await hasValidStepUp(admin);
        if (!ok) {
          throw new AdminMutationError(
            "Please re-enter your administrator password to soft-delete this registration.",
            403,
            "STEP_UP_REQUIRED"
          );
        }
      }

      const existing = await tx.user.findUnique({
        where: { id },
        include: { payment: true },
      });

      if (!existing || existing.role !== "USER") {
        throw new AdminMutationError("Participant not found", 404);
      }

      if (input.action === "UNLOCK") {
        await tx.user.update({
          where: { id },
          data: { lockedAt: null },
        });
        return {
          result: { message: "Registration unlocked for participant editing." },
          audit: {
            action: "REGISTRATION_UNLOCKED",
            entityType: "Registration",
            entityId: id,
            summary: `Unlocked registration for ${existing.email}`,
            before: { lockedAt: existing.lockedAt },
            after: { lockedAt: null },
          },
        };
      }

      if (input.action === "RELOCK") {
        const now = new Date();
        await tx.user.update({
          where: { id },
          data: { lockedAt: now },
        });
        return {
          result: { message: "Registration locked.", lockedAt: now.toISOString() },
          audit: {
            action: "REGISTRATION_LOCKED",
            entityType: "Registration",
            entityId: id,
            summary: `Relocked registration for ${existing.email}`,
            before: { lockedAt: existing.lockedAt },
            after: { lockedAt: now },
          },
        };
      }

      if (input.action === "SOFT_DELETE") {
        const now = new Date();
        await tx.user.update({
          where: { id },
          data: {
            deletedAt: now,
            deletedBy: admin.id,
            tokenVersion: { increment: 1 },
          },
        });
        return {
          result: { message: "Registration soft-deleted and active sessions terminated." },
          audit: {
            action: "REGISTRATION_SOFT_DELETED",
            entityType: "Registration",
            entityId: id,
            summary: `Soft-deleted registration ${existing.email}`,
            before: { deletedAt: existing.deletedAt },
            after: { deletedAt: now, deletedBy: admin.id },
          },
        };
      }

      if (input.action === "RESTORE") {
        await tx.user.update({
          where: { id },
          data: { deletedAt: null, deletedBy: null },
        });
        return {
          result: { message: "Registration restored." },
          audit: {
            action: "REGISTRATION_RESTORED",
            entityType: "Registration",
            entityId: id,
            summary: `Restored soft-deleted registration ${existing.email}`,
            before: { deletedAt: existing.deletedAt },
            after: { deletedAt: null },
          },
        };
      }

      // RESEND_DECISION_EMAIL
      if (
        !existing.payment ||
        (existing.payment.status !== "APPROVED" && existing.payment.status !== "REJECTED")
      ) {
        throw new AdminMutationError(
          "Decision email can only be resent for Approved or Rejected registrations.",
          400
        );
      }

      resendPayload = {
        email: existing.email,
        name: existing.name,
        status: existing.payment.status as "APPROVED" | "REJECTED",
        registrationCode: existing.registrationCode,
        remark: existing.payment.adminRemark,
        participationType: existing.participationType,
      };

      return {
        result: {
          message: `Decision email queued for ${existing.email}.`,
        },
        audit: {
          action: "DECISION_EMAIL_RESENT",
          entityType: "Registration",
          entityId: id,
          summary: `Resent ${existing.payment.status} decision email to ${existing.email}`,
          before: { status: existing.payment.status },
          after: { email: existing.email, status: existing.payment.status },
        },
      };
    }
  );

  if (res.ok && resendPayload) {
    const p = resendPayload as {
      email: string;
      name: string;
      status: "APPROVED" | "REJECTED";
      registrationCode: string | null;
      remark: string | null;
      participationType: "ABSTRACT" | "DELEGATE" | null;
    };
    try {
      await sendPaymentReviewEmail(
        p.email,
        p.name,
        p.status,
        p.registrationCode,
        p.remark,
        p.participationType
      );
    } catch (err) {
      console.error("Resend decision email warning:", err);
    }
  }

  return res;
}
