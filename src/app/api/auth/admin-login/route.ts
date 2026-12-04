import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SECURITY_LIMITS, isAdminRole } from "@/config/roles";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/csrf";
import { verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403, headers: NO_STORE }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkDbRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many admin login attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: NO_STORE }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid credentials" },
        { status: 400, headers: NO_STORE }
      );
    }

    const { email, password } = parsed.data;
    const now = new Date();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !isAdminRole(user.role) || !user.isVerified || user.deletedAt !== null) {
      return NextResponse.json(
        { error: "Invalid administrator credentials" },
        { status: 401, headers: NO_STORE }
      );
    }

    if (user.disabledAt !== null) {
      return NextResponse.json(
        { error: "This administrator account has been disabled." },
        { status: 403, headers: NO_STORE }
      );
    }

    if (user.lockedUntil && user.lockedUntil > now) {
      const waitSec = Math.max(1, Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 1000));
      return NextResponse.json(
        {
          error: `Account temporarily locked due to repeated failed attempts. Try again in ${Math.ceil(waitSec / 60)} minute(s).`,
        },
        { status: 429, headers: NO_STORE }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      const nextFails = (user.failedLoginAttempts || 0) + 1;
      const shouldLock = nextFails >= ADMIN_SECURITY_LIMITS.maxFailedLoginAttempts;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : nextFails,
          lockedUntil: shouldLock
            ? new Date(now.getTime() + ADMIN_SECURITY_LIMITS.lockoutMinutes * 60 * 1000)
            : null,
        },
      });
      return NextResponse.json(
        {
          error: shouldLock
            ? `Too many failed attempts. Account locked for ${ADMIN_SECURITY_LIMITS.lockoutMinutes} minutes.`
            : "Invalid administrator credentials",
        },
        { status: shouldLock ? 429 : 401, headers: NO_STORE }
      );
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: now,
        },
      }),
      prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminEmail: user.email,
          action: "ADMIN_LOGIN",
          entityType: "AdminSession",
          entityId: user.id,
          summary: `Administrator signed in (${user.role})`,
          ip,
          userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
        },
      }),
    ]);

    const jwt = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
      mustChangePassword: user.mustChangePassword,
    });

    const response = NextResponse.json(
      {
        message: "Administrator login successful",
        mustChangePassword: user.mustChangePassword,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { headers: NO_STORE }
    );
    return await attachSessionCookie(response, jwt, user.role, user.id);
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Administrator login failed" },
      { status: 500, headers: NO_STORE }
    );
  }
}
