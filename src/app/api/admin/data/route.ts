import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { getFeeForCategory, getSiteSettings } from "@/lib/settings";
import { adminDataCleanupSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("data:cleanup");
  if (access.error) return access.error;

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  const [
    usersActive,
    usersSoftDeleted,
    usersDisabled,
    usersVerified,
    usersUnverified,
    admins,
    abstracts,
    paymentsCount,
    auditLogs,
    expiredOrUsedOtpTokens,
    expiredOrUsedResetTokens,
    expiredRateLimits,
    staleUnverifiedCount,
    abstractPathPaymentsWithoutAbstract,
    undecidedStaleCount,
    paymentsForChecks,
    settings,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "USER", deletedAt: null } }),
    prisma.user.count({ where: { role: "USER", deletedAt: { not: null } } }),
    prisma.user.count({ where: { role: "USER", deletedAt: null, disabledAt: { not: null } } }),
    prisma.user.count({ where: { role: "USER", deletedAt: null, isVerified: true } }),
    prisma.user.count({ where: { role: "USER", deletedAt: null, isVerified: false } }),
    prisma.user.count({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, deletedAt: null } }),
    prisma.abstract.count({ where: { user: { role: "USER", deletedAt: null } } }),
    prisma.payment.count({ where: { user: { role: "USER", deletedAt: null } } }),
    prisma.auditLog.count(),
    prisma.otpToken.count({
      where: { OR: [{ expiresAt: { lt: now } }, { used: true }] },
    }),
    prisma.passwordResetToken.count({
      where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
    }),
    prisma.rateLimit.count({ where: { resetAt: { lt: now } } }),
    prisma.user.count({
      where: {
        role: "USER",
        isVerified: false,
        createdAt: { lt: sevenDaysAgo },
        abstract: { is: null },
        payment: { is: null },
      },
    }),
    prisma.user.findMany({
      where: {
        role: "USER",
        deletedAt: null,
        participationType: "ABSTRACT",
        abstract: { is: null },
        payment: { isNot: null },
      },
      select: { id: true, email: true, name: true },
      take: 20,
    }),
    prisma.user.count({
      where: {
        role: "USER",
        deletedAt: null,
        isVerified: true,
        participationType: null,
        createdAt: { lt: threeDaysAgo },
      },
    }),
    prisma.payment.findMany({
      where: { user: { role: "USER", deletedAt: null } },
      select: {
        id: true,
        transactionId: true,
        amount: true,
        user: { select: { id: true, email: true, category: true, feeDue: true } },
      },
    }),
    getSiteSettings(),
  ]);

  const txMap = new Map<string, string[]>();
  const amountMismatches: Array<{ userId: string; email: string; paid: number; expected: number }> = [];

  for (const p of paymentsForChecks) {
    const key = p.transactionId.trim().toUpperCase();
    const list = txMap.get(key) || [];
    list.push(p.user.email);
    txMap.set(key, list);

    const expected = p.user.feeDue ?? getFeeForCategory(p.user.category, settings.fees);
    if (p.amount !== expected) {
      amountMismatches.push({
        userId: p.user.id,
        email: p.user.email,
        paid: p.amount,
        expected,
      });
    }
  }

  const duplicateCaseInsensitiveTxIds = Array.from(txMap.entries())
    .filter(([, emails]) => emails.length > 1)
    .map(([transactionId, emails]) => ({ transactionId, emails }));

  return NextResponse.json(
    {
      counts: {
        usersActive,
        usersSoftDeleted,
        usersDisabled,
        usersVerified,
        usersUnverified,
        admins,
        abstracts,
        payments: paymentsCount,
        auditLogs,
        expiredOrUsedOtpTokens,
        expiredOrUsedResetTokens,
        expiredRateLimits,
      },
      anomalies: {
        staleUnverifiedCount,
        undecidedStaleCount,
        abstractPathPaymentsWithoutAbstract,
        duplicateCaseInsensitiveTxIds,
        amountMismatchCount: amountMismatches.length,
        amountMismatches: amountMismatches.slice(0, 20),
      },
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  return runAdminMutation(
    request,
    {
      permission: "data:cleanup",
      requireStepUp: true,
      schema: adminDataCleanupSchema,
    },
    async ({ input, tx }) => {
      const now = new Date();

      if (input.action === "PURGE_EXPIRED_TOKENS") {
        const [otpRes, resetRes, rateRes] = await Promise.all([
          tx.otpToken.deleteMany({
            where: { OR: [{ expiresAt: { lt: now } }, { used: true }] },
          }),
          tx.passwordResetToken.deleteMany({
            where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
          }),
          tx.rateLimit.deleteMany({
            where: { resetAt: { lt: now } },
          }),
        ]);

        const summaryCounts = {
          otpTokensDeleted: otpRes.count,
          resetTokensDeleted: resetRes.count,
          rateLimitsDeleted: rateRes.count,
        };

        return {
          result: {
            message: `Cleaned up ${otpRes.count} OTP tokens, ${resetRes.count} reset tokens, and ${rateRes.count} rate-limit buckets.`,
            ...summaryCounts,
          },
          audit: {
            action: "DATA_PURGE_EXPIRED_TOKENS",
            entityType: "Database",
            entityId: "cleanup-tokens",
            summary: `Purged expired/used tokens (${otpRes.count} OTP, ${resetRes.count} reset, ${rateRes.count} rate limits)`,
            after: summaryCounts,
          },
        };
      }

      // DELETE_STALE_UNVERIFIED
      if (input.confirmText !== "DELETE UNVERIFIED") {
        throw new AdminMutationError(
          'Please type "DELETE UNVERIFIED" exactly to confirm removing stale unverified accounts.',
          400
        );
      }

      const days = input.olderThanDays ?? 7;
      const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      const candidates = await tx.user.findMany({
        where: {
          role: "USER",
          isVerified: false,
          createdAt: { lt: cutoff },
          abstract: { is: null },
          payment: { is: null },
        },
        select: { id: true, email: true },
        take: 500,
      });

      if (candidates.length === 0) {
        return {
          result: {
            message: `No stale unverified accounts older than ${days} day(s) matched safe deletion criteria.`,
            deletedCount: 0,
          },
          audit: {
            action: "DATA_CLEANUP_STALE_UNVERIFIED",
            entityType: "Database",
            entityId: "cleanup-unverified",
            summary: `Checked stale unverified accounts (>${days}d): 0 deleted`,
            after: { deletedCount: 0, olderThanDays: days },
          },
        };
      }

      const ids = candidates.map((c) => c.id);
      const delRes = await tx.user.deleteMany({
        where: { id: { in: ids } },
      });

      return {
        result: {
          message: `Deleted ${delRes.count} stale unverified account(s) older than ${days} day(s).`,
          deletedCount: delRes.count,
        },
        audit: {
          action: "DATA_CLEANUP_STALE_UNVERIFIED",
          entityType: "Database",
          entityId: "cleanup-unverified",
          summary: `Deleted ${delRes.count} stale unverified account(s) older than ${days} days`,
          after: {
            deletedCount: delRes.count,
            olderThanDays: days,
            sampleEmails: candidates.slice(0, 20).map((c) => c.email),
          },
        },
      };
    }
  );
}
