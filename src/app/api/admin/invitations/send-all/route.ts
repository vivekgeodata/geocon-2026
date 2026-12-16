import { NextRequest } from "next/server";
import {
  INVITATION_CONFIG,
  INVITATION_SEGMENTS,
  INVITATION_SEGMENT_META,
  type InvitationSegment,
} from "@/config/invitations";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { loadAllSegmentsSummary } from "@/lib/invitations/eligibility";
import { invitationSendAllSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return runAdminMutation(
    request,
    {
      permission: "invitations:send",
      requireStepUp: true,
      schema: invitationSendAllSchema,
    },
    async ({ admin, input, tx }) => {
      const attachmentRes = await loadAndValidateScheduleAttachment();
      if (!attachmentRes.meta.valid || !attachmentRes.meta.sha256) {
        throw new AdminMutationError(
          attachmentRes.meta.error || "Schedule PDF attachment is missing or invalid.",
          400
        );
      }

      const snapshot = await loadAllSegmentsSummary();
      const createdCampaigns: Array<{
        campaignId: string;
        segment: InvitationSegment;
        totalCount: number;
      }> = [];

      const recentCampaigns = await tx.emailCampaign.findMany({
        where: {
          createdById: admin.id,
          status: { in: ["DRAFT", "SENDING"] },
          createdAt: { gte: new Date(Date.now() - 10_000) },
        },
        orderBy: { createdAt: "desc" },
      });

      const now = new Date();
      let totalRecipientsQueued = 0;

      for (const seg of INVITATION_SEGMENTS) {
        const segSnapshot = snapshot[seg];
        const eligibleRecipients = segSnapshot.recipients.filter((r) => {
          if (!input.includeAlreadySent && r.alreadySentAt) return false;
          return true;
        });

        if (eligibleRecipients.length === 0) {
          continue;
        }

        const recentDup = recentCampaigns.find((c) => c.segment === seg);
        if (recentDup) {
          createdCampaigns.push({
            campaignId: recentDup.id,
            segment: seg,
            totalCount: recentDup.totalCount,
          });
          totalRecipientsQueued += recentDup.totalCount;
          continue;
        }

        const subject =
          input.subjects?.[seg]?.trim() || INVITATION_SEGMENT_META[seg].defaultSubject;

        const campaign = await tx.emailCampaign.create({
          data: {
            segment: seg,
            type: "INVITATION",
            subject,
            customNote: null,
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

        createdCampaigns.push({
          campaignId: campaign.id,
          segment: seg,
          totalCount: eligibleRecipients.length,
        });
        totalRecipientsQueued += eligibleRecipients.length;
      }

      if (createdCampaigns.length === 0) {
        throw new AdminMutationError(
          "No remaining approved & paid applicants found to invite across Poster, Oral, or Delegate segments.",
          400
        );
      }

      return {
        status: 201,
        result: {
          message: `Initialized invitations across ${createdCampaigns.length} segment(s) (${totalRecipientsQueued} total approved recipients).`,
          campaignIds: createdCampaigns.map((c) => c.campaignId),
          campaigns: createdCampaigns,
          totalCount: totalRecipientsQueued,
        },
        audit: {
          action: INVITATION_CONFIG.auditActions.createAll,
          entityType: "EmailCampaign",
          entityId: createdCampaigns[0].campaignId,
          summary: `Triggered Send-All invitation dispatch across ${createdCampaigns.length} segment(s) (${totalRecipientsQueued} approved & paid participants)`,
          after: {
            campaigns: createdCampaigns,
            totalCount: totalRecipientsQueued,
            includeAlreadySent: input.includeAlreadySent,
          },
        },
      };
    }
  );
}
