import type { InvitationSegment } from "@/config/invitations";
import { prisma } from "@/lib/prisma";

export interface ParticipantEligibilityRecord {
  id: string;
  name: string;
  email: string;
  category: string;
  role: string;
  participationType: "ABSTRACT" | "DELEGATE" | null;
  registrationCode: string | null;
  disabledAt: Date | null;
  deletedAt: Date | null;
  abstract: { title: string; mode: string } | null;
  payment: { status: string; transactionId?: string | null; amount?: number | null } | null;
}

export type ExclusionReasonCode =
  | "SOFT_DELETED"
  | "DISABLED"
  | "MISSING_EMAIL"
  | "NOT_SUBMITTED"
  | "UNDER_REVIEW"
  | "REJECTED"
  | "UNDECIDED_PATH"
  | "ABSTRACT_MISSING_MODE"
  | "DELEGATE_HAS_ABSTRACT"
  | "OTHER_SEGMENT";

export const EXCLUSION_REASON_LABELS: Record<ExclusionReasonCode, string> = {
  SOFT_DELETED: "Soft-deleted registrations",
  DISABLED: "Disabled accounts",
  MISSING_EMAIL: "Missing valid email address",
  NOT_SUBMITTED: "Payment not submitted",
  UNDER_REVIEW: "Payment under review (Pending)",
  REJECTED: "Payment rejected",
  UNDECIDED_PATH: "Approved but no participation path set",
  ABSTRACT_MISSING_MODE: "ABSTRACT registrations with no abstract/mode",
  DELEGATE_HAS_ABSTRACT: "DELEGATE registrations with an attached abstract",
  OTHER_SEGMENT: "Approved in another segment",
};

export type EligibilityEvaluation =
  | {
      eligible: true;
      segment: InvitationSegment;
    }
  | {
      eligible: false;
      code: ExclusionReasonCode;
      reason: string;
    };

export function resolveEligibleSegment(
  user: ParticipantEligibilityRecord
): { ok: true; segment: InvitationSegment } | { ok: false; code: ExclusionReasonCode; reason: string } {
  if (user.role !== "USER") {
    return { ok: false, code: "SOFT_DELETED", reason: "Not a participant account" };
  }
  if (user.deletedAt) {
    return { ok: false, code: "SOFT_DELETED", reason: "Registration is soft-deleted" };
  }
  if (user.disabledAt) {
    return { ok: false, code: "DISABLED", reason: "Account is disabled" };
  }
  if (!user.email || !user.email.trim() || !user.email.includes("@")) {
    return { ok: false, code: "MISSING_EMAIL", reason: "No valid account email address" };
  }
  if (!user.payment) {
    return { ok: false, code: "NOT_SUBMITTED", reason: "Payment has not been submitted" };
  }
  if (!user.payment.transactionId || !user.payment.transactionId.trim() || !(Number(user.payment.amount) > 0)) {
    return {
      ok: false,
      code: "NOT_SUBMITTED",
      reason: "Payment details have not been completed",
    };
  }
  if (user.payment.status === "REJECTED") {
    return { ok: false, code: "REJECTED", reason: "Payment status is REJECTED" };
  }
  if (user.payment.status !== "APPROVED") {
    return { ok: false, code: "UNDER_REVIEW", reason: "Payment status is PENDING / Under Review" };
  }

  if (user.participationType === "ABSTRACT") {
    const mode = user.abstract?.mode?.toUpperCase();
    if (!user.abstract || (mode !== "POSTER" && mode !== "ORAL")) {
      return {
        ok: false,
        code: "ABSTRACT_MISSING_MODE",
        reason: "ABSTRACT registration has no abstract or Oral/Poster mode",
      };
    }
    return { ok: true, segment: mode === "POSTER" ? "POSTER" : "ORAL" };
  }

  if (user.participationType === "DELEGATE") {
    if (user.abstract) {
      return {
        ok: false,
        code: "DELEGATE_HAS_ABSTRACT",
        reason: "DELEGATE registration has an unexpected abstract record",
      };
    }
    return { ok: true, segment: "DELEGATE" };
  }

  return {
    ok: false,
    code: "UNDECIDED_PATH",
    reason: "Approved registration has no participation path selected",
  };
}

export function evaluateParticipantForSegment(
  user: ParticipantEligibilityRecord,
  segment: InvitationSegment
): EligibilityEvaluation {
  const res = resolveEligibleSegment(user);
  if (!res.ok) {
    return { eligible: false, code: res.code, reason: res.reason };
  }
  if (res.segment !== segment) {
    return {
      eligible: false,
      code: "OTHER_SEGMENT",
      reason: `Belongs to ${res.segment} segment`,
    };
  }
  return { eligible: true, segment };
}

export interface SegmentRecipientPreview {
  userId: string;
  registrationId: string;
  registrationCode: string | null;
  name: string;
  email: string;
  category: string;
  abstractTitle: string | null;
  mode: string | null;
  alreadySentAt: string | null;
}

export interface SegmentSummarySnapshot {
  segment: InvitationSegment;
  eligibleCount: number;
  alreadyInvitedCount: number;
  remainingCount: number;
  excludedTotalCount: number;
  otherSegmentApprovedCount: number;
  excludedReasons: Array<{ code: ExclusionReasonCode; label: string; count: number }>;
  recipients: SegmentRecipientPreview[];
}

export async function loadAllSegmentsSummary(): Promise<
  Record<InvitationSegment, SegmentSummarySnapshot>
> {
  const [users, sentLogs] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
      orderBy: [{ registrationCode: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        category: true,
        role: true,
        participationType: true,
        registrationCode: true,
        disabledAt: true,
        deletedAt: true,
        abstract: { select: { title: true, mode: true } },
        payment: { select: { status: true, transactionId: true, amount: true } },
      },
    }),
    prisma.emailRecipient.findMany({
      where: { status: "SENT", sentAt: { not: null } },
      orderBy: { sentAt: "desc" },
      select: {
        userId: true,
        sentAt: true,
        campaign: { select: { segment: true } },
      },
    }),
  ]);

  const sentMap: Record<InvitationSegment, Map<string, string>> = {
    POSTER: new Map(),
    ORAL: new Map(),
    DELEGATE: new Map(),
  };

  for (const row of sentLogs) {
    const seg = row.campaign.segment as InvitationSegment;
    if (sentMap[seg] && !sentMap[seg].has(row.userId) && row.sentAt) {
      sentMap[seg].set(row.userId, row.sentAt.toISOString());
    }
  }

  const buildForSegment = (segment: InvitationSegment): SegmentSummarySnapshot => {
    const reasonCounts = new Map<ExclusionReasonCode, number>();
    let otherSegmentApprovedCount = 0;
    const recipients: SegmentRecipientPreview[] = [];

    for (const u of users) {
      const check = evaluateParticipantForSegment(u, segment);
      if (check.eligible) {
        const sentAt = sentMap[segment].get(u.id) || null;
        recipients.push({
          userId: u.id,
          registrationId: u.id,
          registrationCode: u.registrationCode,
          name: u.name,
          email: u.email,
          category: u.category,
          abstractTitle: u.abstract?.title || null,
          mode: u.abstract?.mode || null,
          alreadySentAt: sentAt,
        });
      } else if (check.code === "OTHER_SEGMENT") {
        otherSegmentApprovedCount += 1;
      } else {
        reasonCounts.set(check.code, (reasonCounts.get(check.code) || 0) + 1);
      }
    }

    const excludedReasons = Array.from(reasonCounts.entries())
      .map(([code, count]) => ({
        code,
        label: EXCLUSION_REASON_LABELS[code],
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const alreadyInvitedCount = recipients.filter((r) => Boolean(r.alreadySentAt)).length;
    const remainingCount = recipients.length - alreadyInvitedCount;
    const excludedTotalCount = Array.from(reasonCounts.values()).reduce((a, b) => a + b, 0);

    return {
      segment,
      eligibleCount: recipients.length,
      alreadyInvitedCount,
      remainingCount,
      excludedTotalCount,
      otherSegmentApprovedCount,
      excludedReasons,
      recipients,
    };
  };

  return {
    POSTER: buildForSegment("POSTER"),
    ORAL: buildForSegment("ORAL"),
    DELEGATE: buildForSegment("DELEGATE"),
  };
}

export async function verifyRecipientEligibilityNow(
  userId: string,
  segment: InvitationSegment
): Promise<
  | {
      eligible: true;
      user: ParticipantEligibilityRecord;
    }
  | {
      eligible: false;
      reason: string;
    }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      category: true,
      role: true,
      participationType: true,
      registrationCode: true,
      disabledAt: true,
      deletedAt: true,
      abstract: { select: { title: true, mode: true } },
      payment: { select: { status: true, transactionId: true, amount: true } },
    },
  });

  if (!user) {
    return { eligible: false, reason: "Registration record no longer exists" };
  }

  const check = evaluateParticipantForSegment(user, segment);
  if (!check.eligible) {
    return { eligible: false, reason: check.reason };
  }
  return { eligible: true, user };
}
