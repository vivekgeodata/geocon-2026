import { NextRequest, NextResponse } from "next/server";
import { INVITATION_CONFIG } from "@/config/invitations";
import {
  ADMIN_NO_STORE_HEADERS,
  AdminMutationError,
  requireAdminApiAccess,
  runAdminMutation,
} from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { invitationCampaignActionSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess("invitations:read");
  if (access.error) return access.error;

  const { id } = await context.params;
  const format = new URL(request.url).searchParams.get("format")?.toLowerCase();

  const campaign = await prisma.emailCampaign.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true, email: true } },
      recipients: {
        orderBy: [{ createdAt: "asc" }],
        include: {
          user: {
            select: {
              name: true,
              registrationCode: true,
              category: true,
              participationType: true,
              abstract: { select: { title: true, mode: true } },
            },
          },
        },
      },
    },
  });

  if (!campaign) {
    return NextResponse.json(
      { error: "Campaign not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const counts = {
    pending: 0,
    sending: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
  };
  for (const r of campaign.recipients) {
    if (r.status === "PENDING") counts.pending += 1;
    else if (r.status === "SENDING") counts.sending += 1;
    else if (r.status === "SENT") counts.sent += 1;
    else if (r.status === "FAILED") counts.failed += 1;
    else if (r.status === "SKIPPED") counts.skipped += 1;
  }

  if (format === "csv") {
    const headers = [
      "Registration ID",
      "Participant Name",
      "Account Email",
      "Segment",
      "Abstract Title",
      "Status",
      "Attempts",
      "Error / Skip Reason",
      "Sent At (UTC)",
    ];
    const lines = [
      headers.map(csvCell).join(","),
      ...campaign.recipients.map((r) =>
        [
          r.user.registrationCode || r.registrationId,
          r.user.name,
          r.toEmail,
          campaign.segment,
          r.user.abstract?.title || "-",
          r.status,
          r.attempts,
          r.lastError || "",
          r.sentAt ? r.sentAt.toISOString() : "",
        ]
          .map(csvCell)
          .join(",")
      ),
    ];

    return new NextResponse("\uFEFF" + lines.join("\r\n"), {
      status: 200,
      headers: {
        ...ADMIN_NO_STORE_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="GEOCON-2026-${campaign.segment}-Campaign-${campaign.id.slice(0, 8)}.csv"`,
      },
    });
  }

  return NextResponse.json(
    {
      campaign: {
        id: campaign.id,
        segment: campaign.segment,
        type: campaign.type,
        subject: campaign.subject,
        customNote: campaign.customNote,
        status: campaign.status,
        totalCount: campaign.totalCount,
        attachmentName: campaign.attachmentName,
        attachmentBytes: campaign.attachmentBytes,
        attachmentSha256: campaign.attachmentSha256,
        createdAt: campaign.createdAt.toISOString(),
        startedAt: campaign.startedAt?.toISOString() || null,
        completedAt: campaign.completedAt?.toISOString() || null,
        createdBy: campaign.createdBy,
      },
      counts,
      recipients: campaign.recipients.map((r) => ({
        id: r.id,
        registrationId: r.registrationId,
        userId: r.userId,
        registrationCode: r.user.registrationCode,
        name: r.user.name,
        toEmail: r.toEmail,
        abstractTitle: r.user.abstract?.title || null,
        status: r.status,
        attempts: r.attempts,
        lastError: r.lastError,
        claimedAt: r.claimedAt?.toISOString() || null,
        sentAt: r.sentAt?.toISOString() || null,
      })),
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  return runAdminMutation(
    request,
    {
      permission: "invitations:send",
      requireStepUp: true,
      schema: invitationCampaignActionSchema,
    },
    async ({ input, tx }) => {
      const campaign = await tx.emailCampaign.findUnique({ where: { id } });
      if (!campaign) {
        throw new AdminMutationError("Campaign not found.", 404);
      }

      if (input.action === "RETRY_FAILED") {
        if (campaign.status === "CANCELLED") {
          throw new AdminMutationError("Cancelled campaigns cannot be retried.", 400);
        }
        const reset = await tx.emailRecipient.updateMany({
          where: { campaignId: id, status: "FAILED" },
          data: { status: "PENDING", claimedAt: null, lastError: null },
        });
        if (reset.count === 0) {
          throw new AdminMutationError("No failed recipients to retry.", 400);
        }
        await tx.emailCampaign.update({
          where: { id },
          data: { status: "SENDING", completedAt: null, startedAt: campaign.startedAt || new Date() },
        });
        return {
          result: {
            message: `Queued ${reset.count} failed recipient(s) for retry.`,
            retriedCount: reset.count,
          },
          audit: {
            action: INVITATION_CONFIG.auditActions.retry,
            entityType: "EmailCampaign",
            entityId: id,
            summary: `Re-queued ${reset.count} failed recipient(s) in ${campaign.segment} campaign`,
            before: { status: campaign.status },
            after: { status: "SENDING", retriedCount: reset.count },
          },
        };
      }

      if (input.action === "CANCEL") {
        const now = new Date();
        const skipped = await tx.emailRecipient.updateMany({
          where: { campaignId: id, status: { in: ["PENDING", "SENDING"] } },
          data: { status: "SKIPPED", lastError: "Cancelled by administrator" },
        });
        await tx.emailCampaign.update({
          where: { id },
          data: { status: "CANCELLED", completedAt: now },
        });
        return {
          result: {
            message: `Campaign cancelled (${skipped.count} pending recipient(s) skipped).`,
            skippedCount: skipped.count,
          },
          audit: {
            action: INVITATION_CONFIG.auditActions.cancel,
            entityType: "EmailCampaign",
            entityId: id,
            summary: `Cancelled ${campaign.segment} invitation campaign (${skipped.count} skipped)`,
            before: { status: campaign.status },
            after: { status: "CANCELLED", skippedCount: skipped.count },
          },
        };
      }

      // START / RESUME
      if (campaign.status === "CANCELLED") {
        throw new AdminMutationError("Cancelled campaigns cannot be resumed.", 400);
      }
      await tx.emailCampaign.update({
        where: { id },
        data: {
          status: "SENDING",
          startedAt: campaign.startedAt || new Date(),
          completedAt: null,
        },
      });
      return {
        result: { message: "Campaign resumed for batch sending." },
        audit: {
          action: INVITATION_CONFIG.auditActions.start,
          entityType: "EmailCampaign",
          entityId: id,
          summary: `Started/resumed ${campaign.segment} invitation campaign`,
          before: { status: campaign.status },
          after: { status: "SENDING" },
        },
      };
    }
  );
}
