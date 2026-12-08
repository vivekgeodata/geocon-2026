import type { ParticipationTypeValue } from "@/config/site";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
} from "./abstract-format";
import { generateRegistrationCode } from "./crypto";
import { sendSubmissionReceivedEmail } from "./email";
import { prisma } from "./prisma";

/**
 * Atomically locks a user's registration (`lockedAt`) once complete for its path:
 * - ABSTRACT: abstract AND non-rejected payment exist
 * - DELEGATE: non-rejected payment exists
 * Sends the single "Submission Received" email if `receivedEmailSentAt` has not yet been claimed.
 */
export async function trySendSubmissionReceivedEmail(userId: string): Promise<boolean> {
  const claimed = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      include: {
        abstract: true,
        payment: true,
      },
    });

    if (!user || !user.payment || user.payment.status === "REJECTED") {
      return null;
    }

    const isDelegate = user.participationType === "DELEGATE" && !user.abstract;
    if (!isDelegate && !user.abstract) {
      return null;
    }

    const now = new Date();
    const regId = user.registrationCode || generateRegistrationCode(user.id);
    const effectiveType: ParticipationTypeValue = isDelegate ? "DELEGATE" : "ABSTRACT";

    if (!user.lockedAt) {
      await tx.user.update({
        where: { id: user.id },
        data: {
          lockedAt: now,
          registrationCode: regId,
          participationType: user.participationType ?? effectiveType,
        },
      });
    }

    if (user.receivedEmailSentAt) {
      return null;
    }

    const updated = await tx.user.updateMany({
      where: {
        id: user.id,
        receivedEmailSentAt: null,
      },
      data: {
        receivedEmailSentAt: now,
        lockedAt: user.lockedAt || now,
        registrationCode: regId,
        participationType: user.participationType ?? effectiveType,
      },
    });

    if (updated.count !== 1) {
      return null;
    }

    const latestSubmittedAt =
      user.abstract && user.abstract.submittedAt > user.payment.createdAt
        ? user.abstract.submittedAt
        : user.payment.createdAt;

    return {
      to: user.email,
      name: user.name,
      regId,
      participationType: effectiveType,
      abstractTitle: user.abstract?.title,
      focalTheme: user.abstract?.focalTheme ?? null,
      authorsLine: user.abstract
        ? formatAuthorsWithSuperscripts(
            user.abstract.authors,
            user.abstract.legacyAuthorsText
          )
        : undefined,
      affiliationsLines: user.abstract
        ? formatAffiliationsLines(user.abstract.affiliations)
        : undefined,
      keywords: user.abstract?.keywords,
      mode: user.abstract?.mode,
      category: user.category,
      amount: user.payment.amount,
      transactionId: user.payment.transactionId,
      submittedAt: latestSubmittedAt,
    };
  });

  if (!claimed) {
    return false;
  }

  try {
    await sendSubmissionReceivedEmail(claimed);
    return true;
  } catch (err) {
    console.error("Failed to send Submission Received email:", err);
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { receivedEmailSentAt: null },
      });
    } catch (resetErr) {
      console.error("Failed to reset receivedEmailSentAt after mail error:", resetErr);
    }
    return false;
  }
}
