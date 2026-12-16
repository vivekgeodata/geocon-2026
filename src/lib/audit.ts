import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { hasPermission, requiresStepUpFor, type PermissionKey, type UserRole } from "@/config/roles";
import { getAuthenticatedAdmin, hasValidStepUp } from "@/lib/auth";
import { verifyCsrfForAdmin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export const ADMIN_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const SECRET_KEY_PATTERN =
  /^(password|passwordhash|otphash|token|temppassword|temporarypassword|jti|secret|jwt|salt)$/i;

export function redactSecrets(input: unknown): Prisma.InputJsonValue | undefined {
  if (input === null || input === undefined) return undefined;
  if (Array.isArray(input)) {
    return input.map((item) => redactSecrets(item) ?? null) as Prisma.InputJsonArray;
  }
  if (typeof input === "object") {
    if (input instanceof Date) {
      return input.toISOString();
    }
    const out: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (SECRET_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        const sanitized = redactSecrets(v);
        out[k] = sanitized === undefined ? null : sanitized;
      }
    }
    return out;
  }
  if (typeof input === "string" || typeof input === "number" || typeof input === "boolean") {
    return input;
  }
  return String(input);
}

export interface AuditEntryInput {
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}

export interface AuthenticatedAdminContext {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tokenVersion: number;
}

export class AdminMutationError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Single authoritative security + validation + transaction + immutable audit wrapper
 * for EVERY admin mutation across GEOCON-2026.
 */
export async function runAdminMutation<TInput>(
  request: NextRequest,
  options: {
    permission: PermissionKey;
    requireStepUp?: boolean;
    schema: z.ZodType<TInput>;
  },
  handler: (ctx: {
    admin: AuthenticatedAdminContext;
    input: TInput;
    tx: Prisma.TransactionClient;
  }) => Promise<{
    result: unknown;
    audit: AuditEntryInput | AuditEntryInput[];
    status?: number;
  }>
): Promise<NextResponse> {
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

  if (!hasPermission(admin.role, options.permission)) {
    return NextResponse.json(
      { error: "You do not have permission to perform this action" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const needsStepUp = options.requireStepUp ?? requiresStepUpFor(options.permission);
  if (needsStepUp) {
    const validStepUp = await hasValidStepUp(admin);
    if (!validStepUp) {
      return NextResponse.json(
        {
          error: "Please re-enter your administrator password to confirm this sensitive action.",
          code: "STEP_UP_REQUIRED",
        },
        { status: 403, headers: ADMIN_NO_STORE_HEADERS }
      );
    }
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const parsed = options.schema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Validation failed",
        fieldErrors: Object.fromEntries(
          parsed.error.issues.map((i) => [i.path.join(".") || "form", i.message])
        ),
      },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const ip = getClientIp(request);
  const userAgent = (request.headers.get("user-agent") || "").slice(0, 300) || null;

  try {
    const output = await prisma.$transaction(async (tx) => {
      const handlerOut = await handler({
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role as UserRole,
          tokenVersion: admin.tokenVersion,
        },
        input: parsed.data,
        tx,
      });

      const entries = Array.isArray(handlerOut.audit)
        ? handlerOut.audit
        : [handlerOut.audit];

      for (const entry of entries) {
        await tx.auditLog.create({
          data: {
            adminId: admin.id,
            adminEmail: admin.email,
            action: entry.action,
            entityType: entry.entityType,
            entityId: entry.entityId,
            summary: entry.summary,
            before: redactSecrets(entry.before),
            after: redactSecrets(entry.after),
            ip,
            userAgent,
          },
        });
      }

      return handlerOut;
    },
    { maxWait: 5000, timeout: 25000 });

    return NextResponse.json(output.result, {
      status: output.status ?? 200,
      headers: ADMIN_NO_STORE_HEADERS,
    });
  } catch (err) {
    if (err instanceof AdminMutationError) {
      return NextResponse.json(
        { error: err.message, ...(err.code ? { code: err.code } : {}) },
        { status: err.status, headers: ADMIN_NO_STORE_HEADERS }
      );
    }
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Duplicate unique value detected (e.g. email or transaction ID)." },
        { status: 409, headers: ADMIN_NO_STORE_HEADERS }
      );
    }
    console.error("Admin mutation failure:", err);
    return NextResponse.json(
      { error: "Unable to complete requested action" },
      { status: 500, headers: ADMIN_NO_STORE_HEADERS }
    );
  }
}

export async function requireAdminApiAccess(permission: PermissionKey) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return {
      error: NextResponse.json(
        { error: "Administrator access required" },
        { status: 403, headers: ADMIN_NO_STORE_HEADERS }
      ),
      admin: null,
    };
  }
  if (!hasPermission(admin.role, permission)) {
    return {
      error: NextResponse.json(
        { error: "Insufficient permissions for this action" },
        { status: 403, headers: ADMIN_NO_STORE_HEADERS }
      ),
      admin: null,
    };
  }
  return { error: null, admin };
}
