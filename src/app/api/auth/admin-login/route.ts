import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { verifyPassword } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many admin login attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || user.role !== "ADMIN" || !user.isVerified) {
      return NextResponse.json({ error: "Invalid administrator credentials" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid administrator credentials" }, { status: 401 });
    }

    const jwt = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: "ADMIN",
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json({
      message: "Administrator login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: "ADMIN",
      },
    });
    return attachSessionCookie(response, jwt, "ADMIN");
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "Administrator login failed" }, { status: 500 });
  }
}
