import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

const GENERIC_DISPATCH_MESSAGE =
  "If an account exists for this email, a 6-digit verification code has been sent. Please check your inbox and spam folder.";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const ip = getClientIp(request);
  const ipHourly = await checkDbRateLimit(`forgot-pw-ip:${ip}`, 5, 60 * 60 * 1000);
  if (!ipHourly.allowed) {
    return NextResponse.json(
      {
        error: `Too many password reset requests from this network. Retry in ${ipHourly.retryAfterSeconds}s.`,
        retryAfterSeconds: ipHourly.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(ipHourly.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Valid email is required" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { email } = parsed.data;

    // Rate limit by email BEFORE DB lookup so timing & 429 responses never leak account existence
    const emailCooldown = await checkDbRateLimit(
      `otp-cooldown:PASSWORD_RESET:${email}`,
      1,
      60 * 1000
    );
    if (!emailCooldown.allowed) {
      return NextResponse.json(
        {
          error: `Please wait ${emailCooldown.retryAfterSeconds} seconds before requesting another code.`,
          retryAfterSeconds: emailCooldown.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(emailCooldown.retryAfterSeconds) },
        }
      );
    }

    const emailHourly = await checkDbRateLimit(
      `otp-hourly:PASSWORD_RESET:${email}`,
      5,
      60 * 60 * 1000
    );
    if (!emailHourly.allowed) {
      return NextResponse.json(
        {
          error: "Maximum 5 password reset requests per hour reached. Please try again later.",
          retryAfterSeconds: emailHourly.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(emailHourly.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.deletedAt !== null || user.disabledAt !== null) {
      // Dummy hash keeps timing comparable to registered accounts
      await hashOtp("000000");
      return NextResponse.json(
        { message: GENERIC_DISPATCH_MESSAGE },
        { status: 200, headers: NO_STORE }
      );
    }

    await prisma.otpToken.updateMany({
      where: { userId: user.id, purpose: "PASSWORD_RESET", used: false },
      data: { used: true },
    });

    const otp = generateNumericOtp(6);
    const otpHash = await hashOtp(otp);

    const created = await prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash,
        purpose: "PASSWORD_RESET",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    try {
      await sendOtpEmail(user.email, user.name, otp, "PASSWORD_RESET");
    } catch (mailErr) {
      await prisma.otpToken.update({ where: { id: created.id }, data: { used: true } });
      console.error("Forgot password OTP delivery failed:", mailErr);
      // Do not return 500 specifically on existing email (would reveal account existence)
    }

    return NextResponse.json(
      { message: GENERIC_DISPATCH_MESSAGE },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request right now." },
      { status: 500, headers: NO_STORE }
    );
  }
}
