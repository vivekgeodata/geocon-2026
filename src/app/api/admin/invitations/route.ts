import { NextRequest, NextResponse } from "next/server";
import {
  INVITATION_CONFIG,
  INVITATION_SEGMENT_META,
  getInvitationLimits,
} from "@/config/invitations";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { loadAllSegmentsSummary } from "@/lib/invitations/eligibility";
import { prisma } from "@/lib/prisma";
import { invitationCampaignCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiAccess("invitations:read");
  if (access.error) return access.error;

  const since24h = new Date(Date.now() - INVITATION_CONFIG.rateLimitWindowMs);
  const limits = getInvitationLimits();

  const [attachmentRes, segments, sentLast24Hours, campaignsRaw] = await Promise.all([
    loadAndValidateScheduleAttachment(),
    loadAllSegmentsSummary(),
    prisma.emailRecipient.count({
      where: {
        status: "SENT",
        sentAt: { gte: since24h },
      },
    }),
    prisma.emailCampaign.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        createdBy: { select: { name: true, email: true } },
        recipients: { select: { status: true } },
      },
    }),
  ]);

  const campaigns = campaignsRaw.map((c) => {
    const counts = {
      pending: 0,
      sending: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
    };
    for (const r of c.recipients) {
      if (r.status === "PENDING") counts.pending += 1;
      else if (r.status === "SENDING") counts.sending += 1;
      else if (r.status === "SENT") counts.sent += 1;
      else if (r.status === "FAILED") counts.failed += 1;
      else if (r.status === "SKIPPED") counts.skipped += 1;
    }
    return {
      id: c.id,
      segment: c.segment,
      type: c.type,
      subject: c.subject,
      customNote: c.customNote,
      status: c.status,
      totalCount: c.totalCount,
      attachmentName: c.attachmentName,
      attachmentBytes: c.attachmentBytes,
      createdAt: c.createdAt.toISOString(),
      startedAt: c.startedAt?.toISOString() || null,
      completedAt: c.completedAt?.toISOString() || null,
      createdBy: c.createdBy,
      counts,
    };
  });

  return NextResponse.json(
    {
      attachment: attachmentRes.meta,
      limits: {
        batchSize: limits.batchSize,
        batchDelayMs: limits.batchDelayMs,
        dailyLimit: limits.dailyLimit,
        sentLast24Hours,
        remainingDailyQuota: Math.max(0, limits.dailyLimit - sentLast24Hours),
      },
      segments,
      segmentMeta: INVITATION_SEGMENT_META,
      campaigns,
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  return runAdminMutation(
    request,
    {
      permission: "invitations:send",
      requireStepUp: true,
      schema: invitationCampaignCreateSchema,
    },
    async ({ admin, input, tx }) => {
      const attachmentRes = await loadAndValidateScheduleAttachment();
      if (!attachmentRes.meta.valid || !attachmentRes.meta.sha256) {
        throw new AdminMutationError(
          attachmentRes.meta.error || "Schedule PDF attachment is missing or invalid.",
          400
        );
      }

      const recentDuplicate = await tx.emailCampaign.findFirst({
        where: {
          segment: input.segment,
          createdById: admin.id,
          subject: input.subject,
          status: { in: ["DRAFT", "SENDING"] },
          createdAt: { gte: new Date(Date.now() - 10_000) },
        },
        include: { recipients: { select: { status: true } } },
      });

      if (recentDuplicate) {
        return {
          status: 200,
          result: {
            message: "Campaign already initialized (double-click prevented).",
            campaignId: recentDuplicate.id,
            totalCount: recentDuplicate.totalCount,
            deduplicated: true,
          },
          audit: {
            action: INVITATION_CONFIG.auditActions.create,
            entityType: "EmailCampaign",
            entityId: recentDuplicate.id,
            summary: `Idempotently returned existing ${input.segment} campaign (${recentDuplicate.totalCount} recipients)`,
            after: {
              campaignId: recentDuplicate.id,
              segment: input.segment,
              deduplicated: true,
            },
          },
        };
      }

      const snapshot = await loadAllSegmentsSummary();
      const segSnapshot = snapshot[input.segment];
      const requestedSet = new Set(input.recipientUserIds);

      const eligibleRecipients = segSnapshot.recipients.filter((r) => {
        if (!requestedSet.has(r.userId)) return false;
        if (!input.includeAlreadySent && r.alreadySentAt) return false;
        return true;
      });

      if (eligibleRecipients.length === 0) {
        throw new AdminMutationError(
          "No eligible recipients matched your selection (already-invited participants are excluded unless explicitly re-included).",
          400
        );
      }

      const now = new Date();
      const campaign = await tx.emailCampaign.create({
        data: {
          segment: input.segment,
          type: "INVITATION",
          subject: input.subject,
          customNote: input.customNote?.trim() || null,
          status: "SENDING",
          createdById: admin.id,
          startedAt: now,
          totalCount: eligibleRecipients.length,
          attachmentName: attachmentRes.meta.fileName,
          attachmentBytes: attachmentRes.meta.sizeBytes,
          attachmentSha256: attachmentRes.meta.sha256,
        },
      });

      await tx.emailRecipient.createMany({
        data: eligibleRecipients.map((r) => ({
          campaignId: campaign.id,
          registrationId: r.registrationId,
          userId: r.userId,
          toEmail: r.email,
          status: "PENDING",
        })),
        skipDuplicates: true,
      });

      return {
        status: 201,
        result: {
          message: `Created ${INVITATION_SEGMENT_META[input.segment].title} campaign for ${eligibleRecipients.length} recipient(s).`,
          campaignId: campaign.id,
          totalCount: eligibleRecipients.length,
        },
        audit: [
          {
            action: INVITATION_CONFIG.auditActions.create,
            entityType: "EmailCampaign",
            entityId: campaign.id,
            summary: `Created ${input.segment} invitation campaign (${eligibleRecipients.length} recipients, attachment ${attachmentRes.meta.fileName})`,
            after: {
              segment: input.segment,
              subject: input.subject,
              customNote: campaign.customNote,
              totalCount: eligibleRecipients.length,
              attachmentName: attachmentRes.meta.fileName,
              attachmentBytes: attachmentRes.meta.sizeBytes,
              attachmentSha256: attachmentRes.meta.sha256,
            },
          },
          {
            action: INVITATION_CONFIG.auditActions.start,
            entityType: "EmailCampaign",
            entityId: campaign.id,
            summary: `Started ${input.segment} invitation campaign processing`,
            after: { status: "SENDING" },
          },
        ],
      };
    }
  );
}
