import { NextRequest, NextResponse } from "next/server";
import { isAdminRole } from "@/config/roles";
import {
  clearPasswordResetCookie,
  clearSessionCookie,
  PASSWORD_RESET_COOKIE_NAME,
  verifyPasswordResetToken,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { resetPasswordConfirmSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = await checkDbRateLimit(`reset-pw-ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many password reset attempts. Retry in ${ipLimit.retryAfterSeconds}s.`,
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  const rawResetCookie = request.cookies.get(PASSWORD_RESET_COOKIE_NAME)?.value;
  if (!rawResetCookie) {
    return NextResponse.json(
      { error: "Your password reset session has expired. Please verify your code again." },
      { status: 401, headers: NO_STORE }
    );
  }

  const resetPayload = await verifyPasswordResetToken(rawResetCookie);
  if (!resetPayload) {
    const res = NextResponse.json(
      { error: "Invalid or expired reset session. Please verify your code again." },
      { status: 401, headers: NO_STORE }
    );
    return clearPasswordResetCookie(res);
  }

  try {
    const body = await request.json();
    const parsed = resetPasswordConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { password } = parsed.data;
    const now = new Date();

    const user = await prisma.user.findUnique({
      where: { id: resetPayload.userId },
      select: {
        id: true,
        email: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!user) {
      const res = NextResponse.json(
        { error: "Account not found." },
        { status: 404, headers: NO_STORE }
      );
      return clearPasswordResetCookie(res);
    }

    const tokenRecord = await prisma.passwordResetToken.findUnique({
      where: { jti: resetPayload.jti },
    });

    if (
      !tokenRecord ||
      tokenRecord.userId !== user.id ||
      tokenRecord.usedAt !== null ||
      tokenRecord.expiresAt <= now
    ) {
      const res = NextResponse.json(
        { error: "This reset session has already been used or has expired. Please start again." },
        { status: 401, headers: NO_STORE }
      );
      return clearPasswordResetCookie(res);
    }

    const isSameAsCurrent = await verifyPassword(password, user.passwordHash);
    if (isSameAsCurrent) {
      return NextResponse.json(
        { error: "New password must be different from your current password." },
        { status: 400, headers: NO_STORE }
      );
    }

    const newPasswordHash = await hashPassword(password);

    // Atomically consume reset jti & bump tokenVersion so every active session is revoked
    const consumed = await prisma.$transaction(async (tx) => {
      const claim = await tx.passwordResetToken.updateMany({
        where: {
          jti: resetPayload.jti,
          userId: user.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claim.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          isVerified: true,
          mustChangePassword: false,
          failedLoginAttempts: 0,
          lockedUntil: null,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.otpToken.updateMany({
        where: { userId: user.id, purpose: "PASSWORD_RESET", used: false },
        data: { used: true },
      });

      return true;
    });

    if (!consumed) {
      const res = NextResponse.json(
        { error: "Reset session expired or already used. Please verify a new code." },
        { status: 401, headers: NO_STORE }
      );
      return clearPasswordResetCookie(res);
    }

    const loginPath = isAdminRole(user.role) ? "/admin/login" : "/login";
    const response = NextResponse.json(
      {
        message: "Password updated successfully. You may now sign in with your new password.",
        loginPath,
      },
      { status: 200, headers: NO_STORE }
    );
    clearPasswordResetCookie(response);
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500, headers: NO_STORE }
    );
  }
}
