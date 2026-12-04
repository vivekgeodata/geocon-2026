import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminRole } from "@/config/roles";
import {
  attachPasswordResetCookie,
  signPasswordResetToken,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { verifyOtpHash } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { forgotPasswordVerifyOtpSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = await checkDbRateLimit(`forgot-verify-ip:${ip}`, 15, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many verification attempts. Retry in ${ipLimit.retryAfterSeconds}s.`,
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = forgotPasswordVerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification code" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { email, otp } = parsed.data;
    const emailLimit = await checkDbRateLimit(
      `forgot-verify-email:${email}`,
      10,
      15 * 60 * 1000
    );
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed attempts. Please wait ${emailLimit.retryAfterSeconds}s or request a new code.`,
          retryAfterSeconds: emailLimit.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(emailLimit.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Comparable work via bcrypt against impossible dummy hash
      await verifyOtpHash(otp, "$2b$10$InvalidDummyHashPaddingForTimingEquivalence0000000000");
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 400, headers: NO_STORE }
      );
    }

    const token = await prisma.otpToken.findFirst({
      where: { userId: user.id, purpose: "PASSWORD_RESET", used: false },
      orderBy: { createdAt: "desc" },
    });

    if (!token) {
      return NextResponse.json(
        { error: "No active verification code found. Please request a new code." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (token.expiresAt < new Date()) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (token.attempts >= 5) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json(
        { error: "Maximum 5 wrong attempts reached. Please request a new code." },
        { status: 429, headers: NO_STORE }
      );
    }

    const valid = await verifyOtpHash(otp, token.otpHash);
    if (!valid) {
      const nextAttempts = token.attempts + 1;
      await prisma.otpToken.update({
        where: { id: token.id },
        data: { attempts: nextAttempts, used: nextAttempts >= 5 },
      });
      const remaining = Math.max(0, 5 - nextAttempts);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
              : "Maximum 5 wrong attempts reached. Please request a new code.",
        },
        { status: remaining > 0 ? 400 : 429, headers: NO_STORE }
      );
    }

    const jti = randomUUID();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const normalizedRole = isAdminRole(user.role) ? user.role : "USER";

    await prisma.$transaction([
      prisma.otpToken.update({ where: { id: token.id }, data: { used: true } }),
      prisma.passwordResetToken.create({
        data: {
          jti,
          userId: user.id,
          expiresAt,
        },
      }),
    ]);

    const resetJwt = await signPasswordResetToken({
      userId: user.id,
      email: user.email,
      role: normalizedRole,
      jti,
    });

    const response = NextResponse.json(
      {
        message: "Verification code confirmed. Please choose your new password.",
        accountType: isAdminRole(normalizedRole) ? "ADMIN" : "USER",
      },
      { status: 200, headers: NO_STORE }
    );
    return attachPasswordResetCookie(response, resetJwt);
  } catch (error) {
    console.error("Forgot password OTP verify error:", error);
    return NextResponse.json(
      { error: "Unable to verify code" },
      { status: 500, headers: NO_STORE }
    );
  }
}
