import { SignJWT, jwtVerify } from "jose";
import { ADMIN_SECURITY_LIMITS, isAdminRole, type UserRole } from "@/config/roles";

export const SESSION_COOKIE_NAME = "geocon_session";
export const PASSWORD_RESET_COOKIE_NAME = "geocon_pwd_reset";
export const STEP_UP_COOKIE_NAME = "geocon_admin_stepup";
export const ADMIN_ACTIVITY_COOKIE_NAME = "geocon_admin_activity";
export const CSRF_COOKIE_NAME = "geocon_csrf";

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  tokenVersion?: number;
  mustChangePassword?: boolean;
}

export interface PasswordResetPayload {
  userId: string;
  email: string;
  role: UserRole;
  jti: string;
  purpose: "pwd-reset";
}

export interface StepUpPayload {
  userId: string;
  tokenVersion: number;
  purpose: "admin-stepup";
}

export interface AdminActivityPayload {
  userId: string;
  purpose: "admin-activity";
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

function isValidRole(role: unknown): role is UserRole {
  return role === "USER" || role === "ADMIN" || role === "SUPER_ADMIN";
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const expiry = isAdminRole(payload.role) ? "12h" : "7d";
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    tokenVersion: payload.tokenVersion ?? 0,
    mustChangePassword: Boolean(payload.mustChangePassword),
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
      !isValidRole(payload.role)
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      tokenVersion: typeof payload.tokenVersion === "number" ? payload.tokenVersion : 0,
      mustChangePassword: Boolean(payload.mustChangePassword),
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
      !isValidRole(payload.role)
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

export async function signStepUpToken(payload: {
  userId: string;
  tokenVersion: number;
}): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    tokenVersion: payload.tokenVersion,
    purpose: "admin-stepup",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SECURITY_LIMITS.stepUpTtlSeconds}s`)
    .sign(getJwtSecretKey());
}

export async function verifyStepUpToken(token: string): Promise<StepUpPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (
      payload.purpose !== "admin-stepup" ||
      typeof payload.userId !== "string" ||
      typeof payload.tokenVersion !== "number"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      tokenVersion: payload.tokenVersion,
      purpose: "admin-stepup",
    };
  } catch {
    return null;
  }
}

export async function signAdminActivityToken(userId: string): Promise<string> {
  return new SignJWT({
    userId,
    purpose: "admin-activity",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SECURITY_LIMITS.idleTimeoutSeconds}s`)
    .sign(getJwtSecretKey());
}

export async function verifyAdminActivityToken(
  token: string
): Promise<AdminActivityPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (payload.purpose !== "admin-activity" || typeof payload.userId !== "string") {
      return null;
    }
    return {
      userId: payload.userId,
      purpose: "admin-activity",
    };
  } catch {
    return null;
  }
}
