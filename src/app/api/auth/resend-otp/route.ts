import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { resendOtpSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = await checkDbRateLimit(`resend-otp-ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Retry in ${ipLimit.retryAfterSeconds}s.` },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = resendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { email, purpose } = parsed.data;

    // Keyed by email (not user.id) so non-existent emails cannot be probed via 429
    const cooldown = await checkDbRateLimit(
      `otp-cooldown:${purpose}:${email}`,
      1,
      60 * 1000
    );
    if (!cooldown.allowed) {
      return NextResponse.json(
        {
          error: `Please wait ${cooldown.retryAfterSeconds} seconds before requesting another OTP.`,
          retryAfterSeconds: cooldown.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(cooldown.retryAfterSeconds) },
        }
      );
    }

    const hourly = await checkDbRateLimit(
      `otp-hourly:${purpose}:${email}`,
      5,
      60 * 60 * 1000
    );
    if (!hourly.allowed) {
      return NextResponse.json(
        {
          error: "Maximum 5 OTP requests per hour reached. Please try again later.",
          retryAfterSeconds: hourly.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(hourly.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.deletedAt !== null || user.disabledAt !== null) {
      // Constant-work dummy hash so unknown email timing matches existing email path
      await hashOtp("000000");
      return NextResponse.json(
        { message: "If an eligible account exists, a new OTP has been dispatched." },
        { status: 200, headers: NO_STORE }
      );
    }

    if (purpose === "SIGNUP_VERIFY" && user.isVerified) {
      return NextResponse.json(
        { error: "This account is already verified. Please log in." },
        { status: 400, headers: NO_STORE }
      );
    }

    await prisma.otpToken.updateMany({
      where: { userId: user.id, purpose, used: false },
      data: { used: true },
    });

    const otp = generateNumericOtp(6);
    const otpHash = await hashOtp(otp);

    const created = await prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash,
        purpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    let delivery: { mode: "smtp" | "dev-log" } = { mode: "smtp" };
    try {
      delivery = await sendOtpEmail(user.email, user.name, otp, purpose);
    } catch (mailErr) {
      await prisma.otpToken.update({ where: { id: created.id }, data: { used: true } });
      console.error("Resend OTP email delivery failed:", mailErr);
      if (purpose === "SIGNUP_VERIFY") {
        return NextResponse.json(
          { error: "Unable to send OTP email right now. Please try again shortly." },
          { status: 500, headers: NO_STORE }
        );
      }
      // For PASSWORD_RESET, still return generic non-enumerating message
    }

    return NextResponse.json(
      {
        message: "If an eligible account exists, a new OTP has been dispatched.",
        ...(purpose === "SIGNUP_VERIFY" && delivery.mode === "dev-log"
          ? { smtpMode: "dev-log" }
          : {}),
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Resend OTP error:", error);
    return NextResponse.json(
      { error: "Failed to process OTP request" },
      { status: 500, headers: NO_STORE }
    );
  }
}
