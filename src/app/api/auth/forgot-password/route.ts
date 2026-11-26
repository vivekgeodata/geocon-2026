import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`forgot-pw:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Valid email is required" },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (user && user.role === "USER") {
      const latest = await prisma.otpToken.findFirst({
        where: { userId: user.id, purpose: "RESET_PASSWORD" },
        orderBy: { createdAt: "desc" },
      });

      if (latest) {
        const elapsed = Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
        if (elapsed < 60) {
          return NextResponse.json(
            { error: `Please wait ${60 - elapsed} seconds before requesting another OTP.` },
            { status: 429 }
          );
        }
      }

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const hourlyCount = await prisma.otpToken.count({
        where: {
          userId: user.id,
          purpose: "RESET_PASSWORD",
          createdAt: { gte: oneHourAgo },
        },
      });

      if (hourlyCount >= 5) {
        return NextResponse.json(
          { error: "Maximum 5 password reset OTPs per hour reached. Try again later." },
          { status: 429 }
        );
      }

      await prisma.otpToken.updateMany({
        where: { userId: user.id, purpose: "RESET_PASSWORD", used: false },
        data: { used: true },
      });

      const otp = generateNumericOtp(6);
      const otpHash = await hashOtp(otp);

      await prisma.otpToken.create({
        data: {
          userId: user.id,
          otpHash,
          purpose: "RESET_PASSWORD",
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      await sendOtpEmail(user.email, user.name, otp, "RESET_PASSWORD");
    }

    return NextResponse.json({
      message: "If an account exists for this email, a 6-digit password reset OTP has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
