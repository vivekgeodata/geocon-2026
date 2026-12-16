import { NextRequest } from "next/server";
import {
  INVITATION_CONFIG,
  INVITATION_SEGMENT_META,
  getInvitationLimits,
} from "@/config/invitations";
import { AdminMutationError, runAdminMutation } from "@/lib/audit";
import { generateRegistrationCode } from "@/lib/crypto";
import { sendInvitationMail } from "@/lib/email";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { verifyRecipientEligibilityNow } from "@/lib/invitations/eligibility";
import { renderInvitationEmail } from "@/lib/invitations/render";
import { getSiteSettings } from "@/lib/settings";
import { invitationSingleResendSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function sanitizeShortError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Email delivery failed");
  return raw
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 220);
}

export async function POST(request: NextRequest) {
  let postCommitJob: {
    campaignId: string;
    recipientId: string;
    toEmail: string;
    subject: string;
    html: string;
    text: string;
    attachment: {
      filename: string;
      content: Buffer;
      contentType: "application/pdf";
    };
  } | null = null;

  const res = await runAdminMutation(
    request,
    {
      permission: "invitations:send",
      requireStepUp: true,
      schema: invitationSingleResendSchema,
    },
    async ({ admin, input, tx }) => {
      const attachmentRes = await loadAndValidateScheduleAttachment();
      if (!attachmentRes.meta.valid || !attachmentRes.buffer || !attachmentRes.meta.sha256) {
        throw new AdminMutationError(
          attachmentRes.meta.error || "Schedule PDF attachment is missing or invalid.",
          400
        );
      }

      const since24h = new Date(Date.now() - INVITATION_CONFIG.rateLimitWindowMs);
      const limits = getInvitationLimits();
      const sentLast24h = await tx.emailRecipient.count({
        where: { status: "SENT", sentAt: { gte: since24h } },
      });
      if (sentLast24h >= limits.dailyLimit) {
        throw new AdminMutationError(
          `Daily email limit (${limits.dailyLimit}) reached in the last 24 hours. Please resume tomorrow.`,
          429
        );
      }

      const targetUser = await tx.user.findUnique({
        where: { id: input.userId },
        select: {
          id: true,
          role: true,
          participationType: true,
          registrationCode: true,
          abstract: { select: { title: true, mode: true } },
          payment: { select: { status: true } },
        },
      });

      if (!targetUser || targetUser.role !== "USER") {
        throw new AdminMutationError("Participant registration not found.", 404);
      }

      const segment =
        targetUser.participationType === "DELEGATE"
          ? "DELEGATE"
          : targetUser.abstract?.mode === "POSTER"
            ? "POSTER"
            : targetUser.abstract?.mode === "ORAL"
              ? "ORAL"
              : null;

      if (!segment) {
        throw new AdminMutationError(
          "Registration has no valid Oral, Poster, or Delegate segment.",
          400
        );
      }

      const eligibility = await verifyRecipientEligibilityNow(targetUser.id, segment);
      if (!eligibility.eligible) {
        throw new AdminMutationError(eligibility.reason, 400);
      }

      const user = eligibility.user;
      const regId = user.registrationCode || generateRegistrationCode(user.id);
      if (!user.registrationCode) {
        await tx.user.update({
          where: { id: user.id },
          data: { registrationCode: regId },
        });
      }

      const settings = await getSiteSettings();
      const rendered = renderInvitationEmail({
        segment,
        recipient: {
          name: user.name,
          regId,
          category: user.category,
          abstractTitle: user.abstract?.title || null,
        },
        subjectTemplate: INVITATION_SEGMENT_META[segment].defaultSubject,
        customNote: input.customNote,
        importantDates: settings.importantDates,
      });

      const now = new Date();
      const campaign = await tx.emailCampaign.create({
        data: {
          segment,
          type: "INVITATION",
          subject: INVITATION_SEGMENT_META[segment].defaultSubject,
          customNote: input.customNote?.trim() || null,
          status: "SENDING",
          createdById: admin.id,
          startedAt: now,
          totalCount: 1,
          attachmentName: attachmentRes.meta.fileName,
          attachmentBytes: attachmentRes.meta.sizeBytes,
          attachmentSha256: attachmentRes.meta.sha256,
        },
      });

      const recipient = await tx.emailRecipient.create({
        data: {
          campaignId: campaign.id,
          registrationId: user.id,
          userId: user.id,
          toEmail: user.email,
          status: "SENDING",
          attempts: 1,
          claimedAt: now,
        },
      });

      postCommitJob = {
        campaignId: campaign.id,
        recipientId: recipient.id,
        toEmail: user.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        attachment: {
          filename: attachmentRes.meta.fileName,
          content: attachmentRes.buffer,
          contentType: "application/pdf",
        },
      };

      return {
        result: {
          message: `Sending ${segment} invitation to ${user.email}...`,
          campaignId: campaign.id,
          segment,
        },
        audit: {
          action: INVITATION_CONFIG.auditActions.resendSingle,
          entityType: "EmailCampaign",
          entityId: campaign.id,
          summary: `Triggered individual ${segment} invitation resend to ${user.email}`,
          after: {
            userId: user.id,
            toEmail: user.email,
            segment,
            attachmentName: attachmentRes.meta.fileName,
          },
        },
      };
    }
  );

  if (!res.ok || !postCommitJob) {
    return res;
  }

  const job = postCommitJob as {
    campaignId: string;
    recipientId: string;
    toEmail: string;
    subject: string;
    html: string;
    text: string;
    attachment: {
      filename: string;
      content: Buffer;
      contentType: "application/pdf";
    };
  };

  try {
    await sendInvitationMail({
      to: job.toEmail,
      subject: job.subject,
      html: job.html,
      text: job.text,
      attachment: job.attachment,
    });
    const sentAt = new Date();
    const { prisma } = await import("@/lib/prisma");
    await prisma.$transaction([
      prisma.emailRecipient.update({
        where: { id: job.recipientId },
        data: { status: "SENT", sentAt, lastError: null },
      }),
      prisma.emailCampaign.update({
        where: { id: job.campaignId },
        data: { status: "COMPLETED", completedAt: sentAt },
      }),
    ]);

    return new Response(
      JSON.stringify({
        message: `Invitation sent to ${job.toEmail}.`,
        sentAt: sentAt.toISOString(),
        campaignId: job.campaignId,
      }),
      { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const reason = sanitizeShortError(err);
    const { prisma } = await import("@/lib/prisma");
    await prisma.$transaction([
      prisma.emailRecipient.update({
        where: { id: job.recipientId },
        data: { status: "FAILED", lastError: reason },
      }),
      prisma.emailCampaign.update({
        where: { id: job.campaignId },
        data: { status: "PARTIAL", completedAt: new Date() },
      }),
    ]);

    return new Response(
      JSON.stringify({
        error: `Unable to send invitation email: ${reason}`,
      }),
      { status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }
}
