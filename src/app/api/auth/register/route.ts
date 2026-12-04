import { NextRequest, NextResponse } from "next/server";
import { isAdminRole } from "@/config/roles";
import { prisma } from "@/lib/prisma";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp, hashPassword } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = await checkDbRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many registration attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const { name, email, password, phone, institution, category, cityCountry } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      if (existing.deletedAt !== null || existing.disabledAt !== null) {
        return NextResponse.json(
          { error: "This email address is unavailable. Please contact the Secretariat." },
          { status: 409 }
        );
      }
      if (isAdminRole(existing.role) || existing.isVerified) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in." },
          { status: 409 }
        );
      }
    }

    const passwordHash = await hashPassword(password);

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name,
            passwordHash,
            phone,
            institution,
            category,
            cityCountry,
            role: "USER",
            isVerified: false,
          },
        })
      : await prisma.user.create({
          data: {
            name,
            email,
            passwordHash,
            phone,
            institution,
            category,
            cityCountry,
            role: "USER",
            isVerified: false,
          },
        });

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await prisma.otpToken.count({
      where: {
        userId: user.id,
        purpose: "SIGNUP_VERIFY",
        createdAt: { gte: oneHourAgo },
      },
    });
    if (recentCount >= 5) {
      return NextResponse.json(
        { error: "Maximum 5 OTP requests per hour reached. Please try again later." },
        { status: 429 }
      );
    }

    await prisma.otpToken.updateMany({
      where: { userId: user.id, purpose: "SIGNUP_VERIFY", used: false },
      data: { used: true },
    });

    const otp = generateNumericOtp(6);
    const otpHash = await hashOtp(otp);

    const createdToken = await prisma.otpToken.create({
      data: {
        userId: user.id,
        otpHash,
        purpose: "SIGNUP_VERIFY",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    let delivery: { mode: "smtp" | "dev-log" };
    try {
      delivery = await sendOtpEmail(user.email, user.name, otp, "SIGNUP_VERIFY");
    } catch (mailErr) {
      await prisma.otpToken
        .update({ where: { id: createdToken.id }, data: { used: true } })
        .catch(() => undefined);
      console.error("Registration OTP delivery failed:", mailErr);
      return NextResponse.json(
        {
          error:
            "Unable to send verification OTP email. Check SMTP credentials and try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message:
          delivery.mode === "dev-log"
            ? "Account created. Local SMTP credentials are not configured, so the OTP was logged to the server terminal."
            : "Account created. Please verify the 6-digit OTP sent to your email.",
        email: user.email,
        smtpMode: delivery.mode,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Registration failed. Please try again later." },
      { status: 500 }
    );
  }
}
