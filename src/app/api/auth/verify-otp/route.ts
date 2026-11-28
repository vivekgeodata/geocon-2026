import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { verifyOtpHash } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyOtpSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`verify-otp:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many verification attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid OTP payload" },
        { status: 400 }
      );
    }

    const { email, otp } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "No account found for this email" }, { status: 404 });
    }

    if (user.isVerified) {
      return NextResponse.json(
        { error: "Account is already verified. Please log in." },
        { status: 400 }
      );
    }

    const token = await prisma.otpToken.findFirst({
      where: {
        userId: user.id,
        purpose: "SIGNUP_VERIFY",
        used: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!token) {
      return NextResponse.json(
        { error: "No active OTP found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (token.expiresAt < new Date()) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json(
        { error: "OTP has expired. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (token.attempts >= 5) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json(
        { error: "Maximum 5 wrong attempts reached. Please resend a new OTP." },
        { status: 429 }
      );
    }

    const valid = await verifyOtpHash(otp, token.otpHash);
    if (!valid) {
      const nextAttempts = token.attempts + 1;
      await prisma.otpToken.update({
        where: { id: token.id },
        data: {
          attempts: nextAttempts,
          used: nextAttempts >= 5,
        },
      });
      const remaining = Math.max(0, 5 - nextAttempts);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
              : "Maximum 5 wrong attempts reached. Please request a new OTP.",
        },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.otpToken.update({ where: { id: token.id }, data: { used: true } }),
      prisma.user.update({ where: { id: user.id }, data: { isVerified: true } }),
    ]);

    const jwt = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: "USER",
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json({
      message: "Email verified successfully. Your account is now active.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: "USER",
      },
    });
    return attachSessionCookie(response, jwt, "USER");
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json({ error: "OTP verification failed" }, { status: 500 });
  }
}
