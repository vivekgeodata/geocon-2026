import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "geocon_session";
export const PASSWORD_RESET_COOKIE_NAME = "geocon_pwd_reset";

export interface SessionPayload {
  userId: string;
  email: string;
  role: "USER" | "ADMIN";
  tokenVersion?: number;
}

export interface PasswordResetPayload {
  userId: string;
  email: string;
  role: "USER" | "ADMIN";
  jti: string;
  purpose: "pwd-reset";
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set and at least 16 characters in production");
    }
    return new TextEncoder().encode("geocon-2026-fallback-dev-secret-key");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const expiry = payload.role === "ADMIN" ? "12h" : "7d";
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    tokenVersion: payload.tokenVersion ?? 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiry)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "USER" && payload.role !== "ADMIN")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      tokenVersion: typeof payload.tokenVersion === "number" ? payload.tokenVersion : 0,
    };
  } catch {
    return null;
  }
}

export async function signPasswordResetToken(
  payload: Omit<PasswordResetPayload, "purpose">
): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    purpose: "pwd-reset",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(payload.jti)
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getJwtSecretKey());
}

export async function verifyPasswordResetToken(
  token: string
): Promise<PasswordResetPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (
      payload.purpose !== "pwd-reset" ||
      typeof payload.jti !== "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "USER" && payload.role !== "ADMIN")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      jti: payload.jti,
      purpose: "pwd-reset",
    };
  } catch {
    return null;
  }
}
