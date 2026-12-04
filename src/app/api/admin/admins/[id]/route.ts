import { NextRequest, NextResponse } from "next/server";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin, hasValidStepUp } from "@/lib/auth";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  runAdminMutation,
} from "@/lib/audit";
import { verifyCsrfForAdmin } from "@/lib/csrf";
import { generateTemporaryPassword, hashPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { adminManageAccountSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  return runAdminMutation(
    request,
    {
      permission: "admins:manage",
      requireStepUp: true,
      schema: adminManageAccountSchema,
    },
    async ({ admin, input, tx }) => {
      const target = await tx.user.findUnique({ where: { id } });
      if (!target || (target.role !== "ADMIN" && target.role !== "SUPER_ADMIN")) {
        throw new AdminMutationError("Administrator account not found", 404);
      }

      if (input.action === "SET_ROLE") {
        if (!input.role) {
          throw new AdminMutationError("Target role is required", 400);
        }
        if (target.id === admin.id) {
          throw new AdminMutationError(
            "You cannot change your own role while signed in.",
            400
          );
        }
        if (target.role === "SUPER_ADMIN" && input.role !== "SUPER_ADMIN") {
          const activeSuperAdmins = await tx.user.count({
            where: { role: "SUPER_ADMIN", disabledAt: null, deletedAt: null },
          });
          if (activeSuperAdmins <= 1) {
            throw new AdminMutationError(
              "Cannot demote the last active Super Admin account.",
              400
            );
          }
        }

        const updated = await tx.user.update({
          where: { id: target.id },
          data: {
            role: input.role,
            tokenVersion: { increment: 1 },
          },
          select: { id: true, email: true, role: true, tokenVersion: true },
        });

        return {
          result: {
            message: `Role updated to ${input.role} for ${target.email}. Active sessions were invalidated.`,
            admin: updated,
          },
          audit: {
            action: "ADMIN_ROLE_CHANGED",
            entityType: "AdminAccount",
            entityId: target.id,
            summary: `Changed role of ${target.email} from ${target.role} to ${input.role}`,
            before: { role: target.role },
            after: { role: input.role },
          },
        };
      }

      if (input.action === "DISABLE") {
        if (target.id === admin.id) {
          throw new AdminMutationError("You cannot disable your own account.", 400);
        }
        if (target.role === "SUPER_ADMIN" && !target.disabledAt) {
          const activeSuperAdmins = await tx.user.count({
            where: { role: "SUPER_ADMIN", disabledAt: null, deletedAt: null },
          });
          if (activeSuperAdmins <= 1) {
            throw new AdminMutationError(
              "Cannot disable the last active Super Admin account.",
              400
            );
          }
        }
        const now = new Date();
        await tx.user.update({
          where: { id: target.id },
          data: { disabledAt: now, tokenVersion: { increment: 1 } },
        });
        return {
          result: { message: `Administrator ${target.email} disabled.` },
          audit: {
            action: "ADMIN_DISABLED",
            entityType: "AdminAccount",
            entityId: target.id,
            summary: `Disabled administrator account ${target.email}`,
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
          result: { message: `Administrator ${target.email} re-enabled.` },
          audit: {
            action: "ADMIN_ENABLED",
            entityType: "AdminAccount",
            entityId: target.id,
            summary: `Enabled administrator account ${target.email}`,
            before: { disabledAt: target.disabledAt, lockedUntil: target.lockedUntil },
            after: { disabledAt: null, lockedUntil: null },
          },
        };
      }

      if (input.action === "FORCE_LOGOUT") {
        await tx.user.update({
          where: { id: target.id },
          data: { tokenVersion: { increment: 1 } },
        });
        return {
          result: { message: `All sessions revoked for ${target.email}.` },
          audit: {
            action: "ADMIN_FORCE_LOGOUT",
            entityType: "AdminAccount",
            entityId: target.id,
            summary: `Revoked all active sessions for administrator ${target.email}`,
            before: { tokenVersion: target.tokenVersion },
            after: { tokenVersion: target.tokenVersion + 1 },
          },
        };
      }

      // GENERATE_TEMP_PASSWORD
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
          action: "ADMIN_TEMP_PASSWORD_GENERATED",
          entityType: "AdminAccount",
          entityId: target.id,
          summary: `Generated one-time temporary password for ${target.email}`,
          before: { mustChangePassword: target.mustChangePassword },
          after: { mustChangePassword: true, sessionsRevoked: true },
        },
      };
    }
  );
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
  if (!admin || !hasPermission(admin.role, "admins:manage")) {
    return NextResponse.json(
      { error: "Super Admin privileges required." },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const stepUpOk = await hasValidStepUp(admin);
  if (!stepUpOk) {
    return NextResponse.json(
      {
        error: "Please re-enter your administrator password before deleting an admin account.",
        code: "STEP_UP_REQUIRED",
      },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete your own active administrator account." },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || (target.role !== "ADMIN" && target.role !== "SUPER_ADMIN")) {
    return NextResponse.json(
      { error: "Administrator account not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  if (target.role === "SUPER_ADMIN" && !target.disabledAt && !target.deletedAt) {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", disabledAt: null, deletedAt: null },
    });
    if (activeSuperAdmins <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last active Super Admin account." },
        { status: 400, headers: ADMIN_NO_STORE_HEADERS }
      );
    }
  }

  const ip = getClientIp(request);
  const userAgent = (request.headers.get("user-agent") || "").slice(0, 300) || null;

  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id: target.id } });
    await tx.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "ADMIN_ACCOUNT_DELETED",
        entityType: "AdminAccount",
        entityId: target.id,
        summary: `Deleted ${target.role} account ${target.email}`,
        before: {
          email: target.email,
          name: target.name,
          role: target.role,
        },
        after: { deleted: true },
        ip,
        userAgent,
      },
    });
  });

  return NextResponse.json(
    { message: `Administrator account ${target.email} deleted.` },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
