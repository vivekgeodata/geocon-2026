import { NextRequest } from "next/server";
import { hasPermission, type PermissionKey } from "@/config/roles";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import {
  generateNumericOtp,
  generateTemporaryPassword,
  hashOtp,
  hashPassword,
} from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { adminUserCredentialActionSchema } from "@/lib/validators";

const ACTION_PERMISSION: Record<string, PermissionKey> = {
  SEND_RESET_OTP: "users:reset_password",
  GENERATE_TEMP_PASSWORD: "users:reset_password",
  FORCE_LOGOUT: "users:force_logout",
  DISABLE: "users:disable",
  ENABLE: "users:disable",
  SOFT_DELETE: "users:soft_delete",
  RESTORE: "users:soft_delete",
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let pendingResetOtp: { email: string; name: string; otp: string } | null = null;

  const res = await runAdminMutation(
    request,
    {
      permission: "users:reset_password",
      requireStepUp: true,
      schema: adminUserCredentialActionSchema,
    },
    async ({ admin, input, tx }) => {
      const requiredPerm = ACTION_PERMISSION[input.action];
      if (!requiredPerm || !hasPermission(admin.role, requiredPerm)) {
        throw new AdminMutationError("Insufficient permissions for this action", 403);
      }

      const target = await tx.user.findUnique({ where: { id } });
      if (!target || target.role !== "USER") {
        throw new AdminMutationError("Participant account not found", 404);
      }

      if (input.action === "SEND_RESET_OTP") {
        const otp = generateNumericOtp(6);
        const otpHash = await hashOtp(otp);

        await tx.otpToken.updateMany({
          where: { userId: target.id, purpose: "PASSWORD_RESET", used: false },
          data: { used: true },
        });

        await tx.otpToken.create({
          data: {
            userId: target.id,
            otpHash,
            purpose: "PASSWORD_RESET",
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          },
        });

        pendingResetOtp = {
          email: target.email,
          name: target.name,
          otp,
        };

        return {
          result: {
            message: `Password reset OTP email dispatched to ${target.email}.`,
          },
          audit: {
            action: "USER_RESET_OTP_SENT",
            entityType: "User",
            entityId: target.id,
            summary: `Triggered password reset OTP email for ${target.email}`,
            before: { email: target.email },
            after: { resetOtpSent: true },
          },
        };
      }

      if (input.action === "GENERATE_TEMP_PASSWORD") {
        const temporaryPassword = generateTemporaryPassword(14);
        const passwordHash = await hashPassword(temporaryPassword);

        await tx.user.update({
          where: { id: target.id },
          data: {
            passwordHash,
            mustChangePassword: true,
            failedLoginAttempts: 0,
            lockedUntil: null,
            tokenVersion: { increment: 1 },
          },
        });

        return {
          result: {
            message:
              "One-time temporary password generated. Copy it now — it will not be shown again.",
            temporaryPassword,
          },
          audit: {
            action: "USER_TEMP_PASSWORD_GENERATED",
            entityType: "User",
            entityId: target.id,
            summary: `Generated one-time temporary password for ${target.email}`,
            before: { mustChangePassword: target.mustChangePassword },
            after: { mustChangePassword: true, sessionsRevoked: true },
          },
        };
      }

      if (input.action === "FORCE_LOGOUT") {
        await tx.user.update({
          where: { id: target.id },
          data: { tokenVersion: { increment: 1 } },
        });
        return {
          result: { message: `All active sessions revoked for ${target.email}.` },
          audit: {
            action: "USER_FORCE_LOGOUT",
            entityType: "User",
            entityId: target.id,
            summary: `Forced logout across all sessions for ${target.email}`,
            before: { tokenVersion: target.tokenVersion },
            after: { tokenVersion: target.tokenVersion + 1 },
          },
        };
      }

      if (input.action === "DISABLE") {
        const now = new Date();
        await tx.user.update({
          where: { id: target.id },
          data: {
            disabledAt: now,
            tokenVersion: { increment: 1 },
          },
        });
        return {
          result: { message: `Account disabled for ${target.email}.` },
          audit: {
            action: "USER_DISABLED",
            entityType: "User",
            entityId: target.id,
            summary: `Disabled participant account ${target.email}`,
            before: { disabledAt: target.disabledAt },
            after: { disabledAt: now },
          },
        };
      }

      if (input.action === "ENABLE") {
        await tx.user.update({
          where: { id: target.id },
          data: {
            disabledAt: null,
            failedLoginAttempts: 0,
            lockedUntil: null,
          },
        });
        return {
          result: { message: `Account re-enabled for ${target.email}.` },
          audit: {
            action: "USER_ENABLED",
            entityType: "User",
            entityId: target.id,
            summary: `Enabled participant account ${target.email}`,
            before: { disabledAt: target.disabledAt, lockedUntil: target.lockedUntil },
            after: { disabledAt: null, lockedUntil: null },
          },
        };
      }

      if (input.action === "SOFT_DELETE") {
        const now = new Date();
        await tx.user.update({
          where: { id: target.id },
          data: {
            deletedAt: now,
            deletedBy: admin.id,
            tokenVersion: { increment: 1 },
          },
        });
        return {
          result: { message: `Account ${target.email} soft-deleted.` },
          audit: {
            action: "USER_SOFT_DELETED",
            entityType: "User",
            entityId: target.id,
            summary: `Soft-deleted participant account ${target.email}`,
            before: { deletedAt: target.deletedAt },
            after: { deletedAt: now, deletedBy: admin.id },
          },
        };
      }

      // RESTORE
      await tx.user.update({
        where: { id: target.id },
        data: { deletedAt: null, deletedBy: null },
      });
      return {
        result: { message: `Account ${target.email} restored.` },
        audit: {
          action: "USER_RESTORED",
          entityType: "User",
          entityId: target.id,
          summary: `Restored participant account ${target.email}`,
          before: { deletedAt: target.deletedAt },
          after: { deletedAt: null },
        },
      };
    }
  );

  if (res.ok && pendingResetOtp) {
    const mail = pendingResetOtp as { email: string; name: string; otp: string };
    try {
      await sendOtpEmail(mail.email, mail.name, mail.otp, "PASSWORD_RESET");
    } catch (err) {
      console.error("Failed to dispatch password reset OTP:", err);
    }
  }

  return res;
}
