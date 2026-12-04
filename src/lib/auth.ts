import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_SECURITY_LIMITS, isAdminRole, type UserRole } from "@/config/roles";
import {
  ADMIN_ACTIVITY_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  PASSWORD_RESET_COOKIE_NAME,
  PasswordResetPayload,
  SESSION_COOKIE_NAME,
  STEP_UP_COOKIE_NAME,
  SessionPayload,
  signAdminActivityToken,
  signPasswordResetToken,
  signSessionToken,
  signStepUpToken,
  verifyAdminActivityToken,
  verifyPasswordResetToken,
  verifySessionToken,
  verifyStepUpToken,
} from "./jwt";
import { prisma } from "./prisma";

export {
  ADMIN_ACTIVITY_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  PASSWORD_RESET_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  STEP_UP_COOKIE_NAME,
  signAdminActivityToken,
  signPasswordResetToken,
  signSessionToken,
  signStepUpToken,
  verifyAdminActivityToken,
  verifyPasswordResetToken,
  verifySessionToken,
  verifyStepUpToken,
};
export type { PasswordResetPayload, SessionPayload };

function shouldUseSecureCookie(): boolean {
  const url = process.env.NEXT_PUBLIC_APP_URL || "";
  return url.startsWith("https://");
}

export async function attachSessionCookie(
  response: NextResponse,
  token: string,
  role: UserRole,
  userId?: string
): Promise<NextResponse> {
  const isAdmin = isAdminRole(role);
  const maxAge = isAdmin ? ADMIN_SECURITY_LIMITS.sessionMaxAgeSeconds : 60 * 60 * 24 * 7;
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge,
  });

  const csrfToken = randomBytes(24).toString("hex");
  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge,
  });

  if (isAdmin && userId) {
    const actToken = await signAdminActivityToken(userId);
    response.cookies.set(ADMIN_ACTIVITY_COOKIE_NAME, actToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: shouldUseSecureCookie(),
      path: "/",
      maxAge: ADMIN_SECURITY_LIMITS.idleTimeoutSeconds,
    });
  }

  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(SESSION_COOKIE_NAME, "", opts);
  response.cookies.set(ADMIN_ACTIVITY_COOKIE_NAME, "", opts);
  response.cookies.set(STEP_UP_COOKIE_NAME, "", opts);
  response.cookies.set(CSRF_COOKIE_NAME, "", { ...opts, httpOnly: false });
  return response;
}

export function attachStepUpCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set(STEP_UP_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: ADMIN_SECURITY_LIMITS.stepUpTtlSeconds,
  });
  return response;
}

export function attachPasswordResetCookie(
  response: NextResponse,
  token: string
): NextResponse {
  response.cookies.set(PASSWORD_RESET_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 10,
  });
  return response;
}

export function clearPasswordResetCookie(response: NextResponse): NextResponse {
  response.cookies.set(PASSWORD_RESET_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      institution: true,
      category: true,
      cityCountry: true,
      role: true,
      participationType: true,
      isVerified: true,
      disabledAt: true,
      deletedAt: true,
      mustChangePassword: true,
      registrationCode: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  if (
    !user ||
    !user.isVerified ||
    user.disabledAt !== null ||
    user.deletedAt !== null ||
    user.role !== session.role ||
    (session.tokenVersion ?? 0) !== user.tokenVersion
  ) {
    return null;
  }

  if (isAdminRole(user.role)) {
    const actCookie = cookieStore.get(ADMIN_ACTIVITY_COOKIE_NAME)?.value;
    if (!actCookie) return null;
    const act = await verifyAdminActivityToken(actCookie);
    if (!act || act.userId !== user.id) {
      return null;
    }
  }

  return user;
}

export async function getAuthenticatedParticipant(options?: {
  allowMustChangePassword?: boolean;
}) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "USER") {
    return null;
  }
  if (!options?.allowMustChangePassword && user.mustChangePassword) {
    return null;
  }
  return user;
}

export async function getAuthenticatedAdmin(options?: {
  allowMustChangePassword?: boolean;
}) {
  const user = await getAuthenticatedUser();
  if (!user || !isAdminRole(user.role)) {
    return null;
  }
  if (!options?.allowMustChangePassword && user.mustChangePassword) {
    return null;
  }
  return user;
}

export async function hasValidStepUp(admin: {
  id: string;
  tokenVersion: number;
}): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(STEP_UP_COOKIE_NAME)?.value;
  if (!raw) return false;
  const payload = await verifyStepUpToken(raw);
  if (!payload) return false;
  return payload.userId === admin.id && payload.tokenVersion === admin.tokenVersion;
}
