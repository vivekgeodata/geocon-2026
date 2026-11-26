import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { hashPassword, verifyOtpHash } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`reset-pw:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { email, otp, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.role !== "USER") {
      return NextResponse.json({ error: "Invalid email or OTP" }, { status: 400 });
    }

    const token = await prisma.otpToken.findFirst({
      where: { userId: user.id, purpose: "RESET_PASSWORD", used: false },
      orderBy: { createdAt: "desc" },
    });

    if (!token) {
      return NextResponse.json(
        { error: "No active reset OTP found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (token.expiresAt < new Date()) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json({ error: "OTP has expired. Request a new one." }, { status: 400 });
    }

    if (token.attempts >= 5) {
      await prisma.otpToken.update({ where: { id: token.id }, data: { used: true } });
      return NextResponse.json(
        { error: "Maximum wrong attempts reached. Request a new OTP." },
        { status: 429 }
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
              ? `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
              : "Maximum 5 wrong attempts reached. Request a new OTP.",
        },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.otpToken.update({ where: { id: token.id }, data: { used: true } }),
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, isVerified: true },
      }),
    ]);

    return NextResponse.json({
      message: "Password reset successfully. You may now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
