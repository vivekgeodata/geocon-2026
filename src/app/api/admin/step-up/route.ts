import { NextRequest, NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS } from "@/lib/audit";
import {
  attachStepUpCookie,
  getAuthenticatedAdmin,
  hasValidStepUp,
  signStepUpToken,
} from "@/lib/auth";
import { verifyCsrfForAdmin } from "@/lib/csrf";
import { verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { checkDbRateLimit, getClientIp } from "@/lib/rate-limit";
import { adminStepUpSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Administrator access required" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }
  const valid = await hasValidStepUp(admin);
  return NextResponse.json({ valid }, { headers: ADMIN_NO_STORE_HEADERS });
}

export async function POST(request: NextRequest) {
  if (!verifyCsrfForAdmin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin or CSRF token" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Administrator authentication required" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkDbRateLimit(`admin-stepup:${admin.id}:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many verification attempts. Retry in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  try {
    const body = await request.json();
    const parsed = adminStepUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Password is required" },
        { status: 400, headers: ADMIN_NO_STORE_HEADERS }
      );
    }

    const dbAdmin = await prisma.user.findUnique({
      where: { id: admin.id },
      select: { passwordHash: true, tokenVersion: true },
    });

    if (!dbAdmin) {
      return NextResponse.json(
        { error: "Administrator not found" },
        { status: 404, headers: ADMIN_NO_STORE_HEADERS }
      );
    }

    const ok = await verifyPassword(parsed.data.password, dbAdmin.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Incorrect administrator password" },
        { status: 401, headers: ADMIN_NO_STORE_HEADERS }
      );
    }

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: "ADMIN_STEP_UP_VERIFIED",
        entityType: "AdminSession",
        entityId: admin.id,
        summary: "Administrator completed 5-minute step-up password verification",
        ip,
        userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
      },
    });

    const token = await signStepUpToken({
      userId: admin.id,
      tokenVersion: dbAdmin.tokenVersion,
    });

    const res = NextResponse.json(
      { message: "Identity verified for 5 minutes.", valid: true },
      { headers: ADMIN_NO_STORE_HEADERS }
    );
    return attachStepUpCookie(res, token);
  } catch (error) {
    console.error("Step-up error:", error);
    return NextResponse.json(
      { error: "Verification failed" },
      { status: 500, headers: ADMIN_NO_STORE_HEADERS }
    );
  }
}
