import { NextRequest, NextResponse } from "next/server";
import { isAdminRole, type UserRole } from "@/config/roles";
import {
  attachSessionCookie,
  getAuthenticatedUser,
  signSessionToken,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const sessionUser = await getAuthenticatedUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401, headers: NO_STORE }
    );
  }

  try {
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password details" },
        { status: 400, headers: NO_STORE }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        email: true,
        role: true,
        passwordHash: true,
        tokenVersion: true,
      },
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: "Account not found" },
        { status: 404, headers: NO_STORE }
      );
    }

    const currentValid = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash);
    if (!currentValid) {
      return NextResponse.json(
        { error: "Current or temporary password is incorrect" },
        { status: 400, headers: NO_STORE }
      );
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    const ip = getClientIp(request);
    const userAgent = (request.headers.get("user-agent") || "").slice(0, 300) || null;

    const updated = await prisma.$transaction(async (tx) => {
      const nextUser = await tx.user.update({
        where: { id: dbUser.id },
        data: {
          passwordHash: newHash,
          mustChangePassword: false,
          failedLoginAttempts: 0,
          lockedUntil: null,
          tokenVersion: { increment: 1 },
        },
        select: {
          id: true,
          email: true,
          role: true,
          tokenVersion: true,
        },
      });

      if (isAdminRole(nextUser.role)) {
        await tx.auditLog.create({
          data: {
            adminId: nextUser.id,
            adminEmail: nextUser.email,
            action: "ADMIN_OWN_PASSWORD_CHANGED",
            entityType: "User",
            entityId: nextUser.id,
            summary: "Administrator updated own password",
            ip,
            userAgent,
          },
        });
      }

      return nextUser;
    });

    const jwt = await signSessionToken({
      userId: updated.id,
      email: updated.email,
      role: updated.role as UserRole,
      tokenVersion: updated.tokenVersion,
      mustChangePassword: false,
    });

    const redirectTo = isAdminRole(updated.role) ? "/admin" : "/dashboard";
    const response = NextResponse.json(
      {
        message: "Password updated successfully.",
        redirectTo,
      },
      { headers: NO_STORE }
    );
    return await attachSessionCookie(response, jwt, updated.role as UserRole, updated.id);
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json(
      { error: "Unable to change password" },
      { status: 500, headers: NO_STORE }
    );
  }
}
