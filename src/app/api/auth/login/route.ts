import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { generateNumericOtp, hashOtp, verifyPassword } from "@/lib/crypto";
import { sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Please try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid email or password" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const validPassword = await verifyPassword(password, user.passwordHash);
    if (!validPassword) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.role === "ADMIN") {
      return NextResponse.json(
        { error: "Administrator accounts must log in via /admin/login." },
        { status: 403 }
      );
    }

    if (!user.isVerified) {
      const latest = await prisma.otpToken.findFirst({
        where: { userId: user.id, purpose: "SIGNUP_VERIFY" },
        orderBy: { createdAt: "desc" },
      });
      const canSendFresh =
        !latest || Date.now() - latest.createdAt.getTime() >= 60 * 1000;

      if (canSendFresh) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const hourlyCount = await prisma.otpToken.count({
          where: { userId: user.id, purpose: "SIGNUP_VERIFY", createdAt: { gte: oneHourAgo } },
        });
        if (hourlyCount < 5) {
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
          try {
            await sendOtpEmail(user.email, user.name, otp, "SIGNUP_VERIFY");
          } catch (mailErr) {
            await prisma.otpToken
              .update({ where: { id: createdToken.id }, data: { used: true } })
              .catch(() => undefined);
            console.error("Login unverified OTP email delivery failed:", mailErr);
          }
        }
      }

      return NextResponse.json(
        {
          error: "Your email is not verified yet. Please enter the OTP sent to your email.",
          code: "UNVERIFIED",
          email: user.email,
        },
        { status: 403 }
      );
    }

    const jwt = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: "USER",
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json({
      message: "Signed in successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
    return attachSessionCookie(response, jwt, "USER");
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
