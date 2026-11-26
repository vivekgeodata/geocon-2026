import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { resendOtpSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`resend-otp:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = resendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const { email, purpose } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.role === "ADMIN") {
      return NextResponse.json(
        { message: "If an eligible account exists, a new OTP has been dispatched." },
        { status: 200 }
      );
    }

    if (purpose === "VERIFY_EMAIL" && user.isVerified) {
      return NextResponse.json(
        { error: "This account is already verified. Please log in." },
        { status: 400 }
      );
    }

    const latest = await prisma.otpToken.findFirst({
      where: { userId: user.id, purpose },
      orderBy: { createdAt: "desc" },
    });

    if (latest) {
      const elapsedSeconds = Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
      if (elapsedSeconds < 60) {
        const wait = 60 - elapsedSeconds;
        return NextResponse.json(
          { error: `Please wait ${wait} seconds before requesting another OTP.`, retryAfterSeconds: wait },
          { status: 429 }
        );
      }
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const hourlyCount = await prisma.otpToken.count({
      where: {
        userId: user.id,
        purpose,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (hourlyCount >= 5) {
      return NextResponse.json(
        { error: "Maximum 5 OTP attempts per hour reached. Please try again later." },
        { status: 429 }
      );
    }

    await prisma.otpToken.updateMany({
      where: { userId: user.id, purpose, used: false },
      data: { used: true },
    });

    const otp = generateNumericOtp(6);
    const otpHash = await hashOtp(otp);

    await prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash,
        purpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await sendOtpEmail(user.email, user.name, otp, purpose);

    return NextResponse.json({
      message: "A new 6-digit OTP has been sent to your email.",
      cooldownSeconds: 60,
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return NextResponse.json({ error: "Failed to resend OTP" }, { status: 500 });
  }
}
