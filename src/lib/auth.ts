import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  PASSWORD_RESET_COOKIE_NAME,
  PasswordResetPayload,
  SESSION_COOKIE_NAME,
  SessionPayload,
  signPasswordResetToken,
  signSessionToken,
  verifyPasswordResetToken,
  verifySessionToken,
} from "./jwt";
import { prisma } from "./prisma";

export {
  PASSWORD_RESET_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signPasswordResetToken,
  signSessionToken,
  verifyPasswordResetToken,
  verifySessionToken,
};
export type { PasswordResetPayload, SessionPayload };

function shouldUseSecureCookie(): boolean {
  const url = process.env.NEXT_PUBLIC_APP_URL || "";
  return url.startsWith("https://");
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  role: "USER" | "ADMIN"
): NextResponse {
  const maxAge = role === "ADMIN" ? 60 * 60 * 12 : 60 * 60 * 24 * 7;
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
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
  const session = await getSessionPayload();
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
      isVerified: true,
      registrationCode: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  if (
    !user ||
    !user.isVerified ||
    user.role !== session.role ||
    (session.tokenVersion ?? 0) !== user.tokenVersion
  ) {
    return null;
  }
  return user;
}

export async function getAuthenticatedAdmin() {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") {
    return null;
  }
  return user;
}
