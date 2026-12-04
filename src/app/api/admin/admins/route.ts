import { NextRequest, NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { generateTemporaryPassword, hashPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { adminCreateAccountSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("admins:read");
  if (access.error) return access.error;

  const admins = await prisma.user.findMany({
    where: {
      role: { in: ["ADMIN", "SUPER_ADMIN"] },
      deletedAt: null,
    },
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isVerified: true,
      disabledAt: true,
      mustChangePassword: true,
      lastLoginAt: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ admins }, { headers: ADMIN_NO_STORE_HEADERS });
}

export async function POST(request: NextRequest) {
  return runAdminMutation(
    request,
    {
      permission: "admins:manage",
      requireStepUp: true,
      schema: adminCreateAccountSchema,
    },
    async ({ input, tx }) => {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await tx.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true, role: true },
      });

      if (existing) {
        throw new AdminMutationError(
          `An account with email ${normalizedEmail} already exists (${existing.role}). Use a unique administrator email.`,
          409
        );
      }

      const temporaryPassword = generateTemporaryPassword(14);
      const passwordHash = await hashPassword(temporaryPassword);

      const created = await tx.user.create({
        data: {
          name: input.name,
          email: normalizedEmail,
          passwordHash,
          phone: "+91 0000000000",
          institution: SITE_CONFIG.shortName,
          category: "FACULTY_SCIENTIST",
          cityCountry: "Kochi, India",
          role: input.role,
          isVerified: true,
          mustChangePassword: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isVerified: true,
          disabledAt: true,
          mustChangePassword: true,
          lastLoginAt: true,
          tokenVersion: true,
          createdAt: true,
        },
      });

      return {
        status: 201,
        result: {
          message: `Administrator account ${created.email} created (${created.role}). Copy the one-time temporary password now — it will not be shown again.`,
          admin: created,
          temporaryPassword,
        },
        audit: {
          action: "ADMIN_ACCOUNT_CREATED",
          entityType: "AdminAccount",
          entityId: created.id,
          summary: `Created ${created.role} account for ${created.email}`,
          after: {
            id: created.id,
            name: created.name,
            email: created.email,
            role: created.role,
            mustChangePassword: true,
          },
        },
      };
    }
  );
}
