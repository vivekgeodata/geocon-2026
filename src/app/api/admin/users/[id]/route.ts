import { NextRequest, NextResponse } from "next/server";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin, hasValidStepUp } from "@/lib/auth";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { verifyCsrfForAdmin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { adminUpdateUserSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess("users:read");
  if (access.error) return access.error;

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json(
      { error: "Invalid user ID" },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const [user, otpCount, resetTokenCount, recentAudit] = await Promise.all([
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
        failedLoginAttempts: true,
        lockedUntil: true,
        deletedAt: true,
        deletedBy: true,
        lockedAt: true,
        receivedEmailSentAt: true,
        registrationCode: true,
        tokenVersion: true,
        createdAt: true,
        updatedAt: true,
        abstract: true,
        payment: true,
      },
    }),
    prisma.otpToken.count({ where: { userId: id } }),
    prisma.passwordResetToken.count({ where: { userId: id } }),
    prisma.auditLog.findMany({
      where: { entityId: id },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        adminEmail: true,
        action: true,
        entityType: true,
        summary: true,
        createdAt: true,
      },
    }),
  ]);

  if (!user || user.role !== "USER") {
    return NextResponse.json(
      { error: "Participant account not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      user,
      cascadeSummary: {
        hasAbstract: Boolean(user.abstract),
        hasPayment: Boolean(user.payment),
        otpTokenCount: otpCount,
        resetTokenCount,
      },
      recentAudit,
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let emailChangeOtp: { email: string; name: string; otp: string } | null = null;

  const res = await runAdminMutation(
    request,
    {
      permission: "users:edit",
      schema: adminUpdateUserSchema,
    },
    async ({ input, tx }) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing || existing.role !== "USER") {
        throw new AdminMutationError("Participant account not found", 404);
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      const emailChanged = normalizedEmail !== existing.email.toLowerCase();

      if (emailChanged) {
        const collision = await tx.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true },
        });
        if (collision && collision.id !== existing.id) {
          throw new AdminMutationError(
            "Another account already uses this email address.",
            409
          );
        }
      }

      let otpPlain: string | null = null;
      if (emailChanged) {
        otpPlain = generateNumericOtp(6);
        const otpHash = await hashOtp(otpPlain);
        await tx.otpToken.updateMany({
          where: { userId: existing.id, purpose: "SIGNUP_VERIFY", used: false },
          data: { used: true },
        });
        await tx.otpToken.create({
          data: {
            userId: existing.id,
            otpHash,
            purpose: "SIGNUP_VERIFY",
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          },
        });
        emailChangeOtp = {
          email: normalizedEmail,
          name: input.name,
          otp: otpPlain,
        };
      }

      const updated = await tx.user.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          email: normalizedEmail,
          phone: input.phone,
          institution: input.institution,
          category: input.category,
          cityCountry: input.cityCountry,
          isVerified: emailChanged ? false : input.isVerified,
          ...(emailChanged ? { tokenVersion: { increment: 1 } } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          institution: true,
          category: true,
          cityCountry: true,
          isVerified: true,
          tokenVersion: true,
        },
      });

      return {
        result: {
          message: emailChanged
            ? `Email updated to ${normalizedEmail}. A verification OTP has been sent and existing sessions were signed out.`
            : "Account details updated successfully.",
          emailVerificationRequired: emailChanged,
          user: updated,
        },
        audit: {
          action: emailChanged ? "USER_EMAIL_CHANGED" : "USER_PROFILE_UPDATED",
          entityType: "User",
          entityId: existing.id,
          summary: emailChanged
            ? `Changed email from ${existing.email} to ${normalizedEmail} (OTP re-verification triggered)`
            : `Updated user account profile for ${existing.email}`,
          before: {
            name: existing.name,
            email: existing.email,
            phone: existing.phone,
            institution: existing.institution,
            category: existing.category,
            cityCountry: existing.cityCountry,
            isVerified: existing.isVerified,
          },
          after: updated,
        },
      };
    }
  );

  if (res.ok && emailChangeOtp) {
    const mail = emailChangeOtp as { email: string; name: string; otp: string };
    try {
      await sendOtpEmail(mail.email, mail.name, mail.otp, "SIGNUP_VERIFY");
    } catch (err) {
      console.error("Failed to send OTP after admin email update:", err);
    }
  }

  return res;
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfForAdmin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin or CSRF token" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin || !hasPermission(admin.role, "users:hard_delete")) {
    return NextResponse.json(
      { error: "Super Admin privileges required for permanent deletion." },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const stepUpOk = await hasValidStepUp(admin);
  if (!stepUpOk) {
    return NextResponse.json(
      {
        error: "Please re-enter your administrator password before permanent deletion.",
        code: "STEP_UP_REQUIRED",
      },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  let confirmEmail = "";
  try {
    const body = (await request.json().catch(() => ({}))) as { confirmEmail?: string };
    confirmEmail = String(body?.confirmEmail || "").trim().toLowerCase();
  } catch {
    confirmEmail = "";
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: {
      abstract: { select: { id: true, title: true } },
      payment: { select: { id: true, transactionId: true, amount: true, status: true } },
    },
  });

  if (!target || target.role !== "USER") {
    return NextResponse.json(
      { error: "Participant account not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  if (confirmEmail !== target.email.toLowerCase()) {
    return NextResponse.json(
      { error: `Please type "${target.email}" exactly to confirm permanent deletion.` },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const ip = getClientIp(request);
  const userAgent = (request.headers.get("user-agent") || "").slice(0, 300) || null;

  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id: target.id } });
    await tx.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "USER_HARD_DELETED",
        entityType: "User",
        entityId: target.id,
        summary: `Permanently deleted participant ${target.email} (${target.registrationCode || "no reg code"})`,
        before: {
          email: target.email,
          name: target.name,
          registrationCode: target.registrationCode,
          hadAbstract: Boolean(target.abstract),
          hadPayment: Boolean(target.payment),
        },
        after: { deleted: true },
        ip,
        userAgent,
      },
    });
  });

  return NextResponse.json(
    { message: `Account ${target.email} has been permanently deleted.` },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
