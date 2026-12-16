import { NextRequest, NextResponse } from "next/server";
import type { EmailCampaignStatus } from "@prisma/client";
import { INVITATION_CONFIG, getInvitationLimits } from "@/config/invitations";
import { ADMIN_NO_STORE_HEADERS, requireAdminApiAccess } from "@/lib/audit";
import { verifyCsrfForAdmin } from "@/lib/csrf";
import { generateRegistrationCode } from "@/lib/crypto";
import { createPooledMailTransporter, sendInvitationMail } from "@/lib/email";
import { loadAndValidateScheduleAttachment } from "@/lib/invitations/attachment";
import { verifyRecipientEligibilityNow } from "@/lib/invitations/eligibility";
import { renderInvitationEmail } from "@/lib/invitations/render";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ClaimedRecipientRow {
  id: string;
  userId: string;
  toEmail: string;
  attempts: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeShortError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Delivery failed");
  return raw
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 220);
}

async function getCampaignCounts(campaignId: string) {
  const grouped = await prisma.emailRecipient.groupBy({
    by: ["status"],
    where: { campaignId },
    _count: { status: true },
  });
  const counts = {
    pending: 0,
    sending: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
  };
  for (const row of grouped) {
    if (row.status === "PENDING") counts.pending = row._count.status;
    else if (row.status === "SENDING") counts.sending = row._count.status;
    else if (row.status === "SENT") counts.sent = row._count.status;
    else if (row.status === "FAILED") counts.failed = row._count.status;
    else if (row.status === "SKIPPED") counts.skipped = row._count.status;
  }
  return counts;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfForAdmin(request)) {
    return NextResponse.json(
      { error: "Invalid request origin or CSRF token" },
      { status: 403, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const access = await requireAdminApiAccess("invitations:send");
  if (access.error) return access.error;
  const admin = access.admin!;

  const { id } = await context.params;
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) {
    return NextResponse.json(
      { error: "Campaign not found" },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  if (campaign.status === "CANCELLED" || campaign.status === "COMPLETED") {
    const counts = await getCampaignCounts(id);
    return NextResponse.json(
      {
        campaignId: id,
        status: campaign.status,
        done: true,
        dailyLimitReached: false,
        processedInBatch: 0,
        counts,
      },
      { headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  // Validate schedule attachment strictly before claiming or sending any emails
  const attachmentRes = await loadAndValidateScheduleAttachment();
  if (!attachmentRes.meta.valid || !attachmentRes.buffer) {
    return NextResponse.json(
      {
        error: attachmentRes.meta.error || "Schedule PDF attachment is invalid or missing.",
      },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  // Recover any recipients stuck in SENDING for more than 5 minutes
  const staleCutoff = new Date(Date.now() - INVITATION_CONFIG.staleSendingTimeoutMs);
  await prisma.emailRecipient.updateMany({
    where: {
      campaignId: id,
      status: "SENDING",
      claimedAt: { lt: staleCutoff },
    },
    data: {
      status: "PENDING",
      claimedAt: null,
    },
  });

  // Check 24-hour daily sending quota
  const limits = getInvitationLimits();
  const since24h = new Date(Date.now() - INVITATION_CONFIG.rateLimitWindowMs);
  const sentLast24Hours = await prisma.emailRecipient.count({
    where: {
      status: "SENT",
      sentAt: { gte: since24h },
    },
  });

  const dailyRemaining = Math.max(0, limits.dailyLimit - sentLast24Hours);
  if (dailyRemaining <= 0) {
    const counts = await getCampaignCounts(id);
    return NextResponse.json(
      {
        campaignId: id,
        status: campaign.status,
        done: false,
        dailyLimitReached: true,
        dailyLimit: limits.dailyLimit,
        sentLast24Hours,
        processedInBatch: 0,
        message: `Daily sending limit (${limits.dailyLimit}) reached in the last 24 hours. Campaign paused — click Resume tomorrow.`,
        counts,
      },
      { headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  const claimLimit = Math.min(limits.batchSize, dailyRemaining);

  // Atomically claim up to batchSize pending recipients using Postgres row-level locking
  const claimed = await prisma.$queryRaw<ClaimedRecipientRow[]>`
    UPDATE "EmailRecipient"
    SET "status" = 'SENDING',
        "claimedAt" = NOW(),
        "attempts" = "attempts" + 1,
        "updatedAt" = NOW()
    WHERE "id" IN (
      SELECT "id" FROM "EmailRecipient"
      WHERE "campaignId" = ${id}
        AND "status" = 'PENDING'
      ORDER BY "createdAt" ASC
      LIMIT ${claimLimit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "userId", "toEmail", "attempts"
  `;

  if (claimed.length === 0) {
    const counts = await getCampaignCounts(id);
    let nextStatus: EmailCampaignStatus = campaign.status;
    if (counts.pending === 0 && counts.sending === 0) {
      nextStatus = counts.failed > 0 ? "PARTIAL" : "COMPLETED";
      await prisma.emailCampaign.update({
        where: { id },
        data: { status: nextStatus, completedAt: new Date() },
      });
    }
    return NextResponse.json(
      {
        campaignId: id,
        status: nextStatus,
        done: counts.pending === 0 && counts.sending === 0,
        dailyLimitReached: false,
        processedInBatch: 0,
        counts,
      },
      { headers: ADMIN_NO_STORE_HEADERS }
    );
  }

  if (campaign.status !== "SENDING") {
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: "SENDING", startedAt: campaign.startedAt || new Date() },
    });
  }

  const settings = await getSiteSettings();
  const transporter = createPooledMailTransporter();

  let batchSent = 0;
  let batchFailed = 0;
  let batchSkipped = 0;

  try {
    for (let i = 0; i < claimed.length; i++) {
      const row = claimed[i];

      if (i > 0 && limits.batchDelayMs > 0) {
        await sleep(limits.batchDelayMs);
      }

      // Live re-check eligibility right before sending
      const check = await verifyRecipientEligibilityNow(row.userId, campaign.segment);
      if (!check.eligible) {
        await prisma.emailRecipient.update({
          where: { id: row.id },
          data: {
            status: "SKIPPED",
            lastError: check.reason.slice(0, 220),
          },
        });
        batchSkipped += 1;
        continue;
      }

      const liveUser = check.user;
      const regId = liveUser.registrationCode || generateRegistrationCode(liveUser.id);
      if (!liveUser.registrationCode) {
        await prisma.user.update({
          where: { id: liveUser.id },
          data: { registrationCode: regId },
        });
      }

      const rendered = renderInvitationEmail({
        segment: campaign.segment,
        recipient: {
          name: liveUser.name,
          regId,
          category: liveUser.category,
          abstractTitle: liveUser.abstract?.title || null,
        },
        subjectTemplate: campaign.subject,
        customNote: campaign.customNote,
        importantDates: settings.importantDates,
      });

      try {
        await sendInvitationMail({
          to: liveUser.email,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          attachment: {
            filename: attachmentRes.meta.fileName,
            content: attachmentRes.buffer,
            contentType: "application/pdf",
          },
          transporter,
        });

        await prisma.emailRecipient.update({
          where: { id: row.id },
          data: {
            status: "SENT",
            sentAt: new Date(),
            toEmail: liveUser.email,
            lastError: null,
          },
        });
        batchSent += 1;
      } catch (err) {
        const shortErr = sanitizeShortError(err);
        await prisma.emailRecipient.update({
          where: { id: row.id },
          data: {
            status: "FAILED",
            lastError: shortErr,
          },
        });
        batchFailed += 1;
      }
    }
  } finally {
    try {
      transporter?.close();
    } catch {
      // Ignore close cleanup error
    }
  }

  const counts = await getCampaignCounts(id);
  const done = counts.pending === 0 && counts.sending === 0;
  const finalStatus = done ? (counts.failed > 0 ? "PARTIAL" : "COMPLETED") : "SENDING";

  await Promise.all([
    done
      ? prisma.emailCampaign.update({
          where: { id },
          data: { status: finalStatus, completedAt: new Date() },
        })
      : Promise.resolve(),
    prisma.auditLog.create({
      data: {
        adminId: admin.id,
        adminEmail: admin.email,
        action: INVITATION_CONFIG.auditActions.processBatch,
        entityType: "EmailCampaign",
        entityId: id,
        summary: `Processed batch for ${campaign.segment}: sent ${batchSent}, failed ${batchFailed}, skipped ${batchSkipped}`,
        after: {
          segment: campaign.segment,
          claimed: claimed.length,
          batchSent,
          batchFailed,
          batchSkipped,
          remainingPending: counts.pending,
          campaignStatus: finalStatus,
        },
        ip: getClientIp(request),
        userAgent: (request.headers.get("user-agent") || "").slice(0, 300) || null,
      },
    }),
  ]);

  const refreshedSent24h = sentLast24Hours + batchSent;
  const dailyLimitReached = !done && refreshedSent24h >= limits.dailyLimit;

  return NextResponse.json(
    {
      campaignId: id,
      status: finalStatus,
      done,
      dailyLimitReached,
      dailyLimit: limits.dailyLimit,
      sentLast24Hours: refreshedSent24h,
      processedInBatch: claimed.length,
      batchSent,
      batchFailed,
      batchSkipped,
      counts,
    },
    { headers: ADMIN_NO_STORE_HEADERS }
  );
}
