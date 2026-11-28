import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
} from "./abstract-format";
import { generateRegistrationCode } from "./crypto";
import { sendSubmissionReceivedEmail } from "./email";
import { prisma } from "./prisma";

/**
 * Atomically locks a user's registration (`lockedAt`) once BOTH abstract and
 * non-rejected payment details exist, and sends the single "Submission Received"
 * email if `receivedEmailSentAt` has not yet been claimed.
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

    if (!user || !user.abstract || !user.payment || user.payment.status === "REJECTED") {
      return null;
    }

    const now = new Date();
    const regId = user.registrationCode || generateRegistrationCode(user.id);

    // Ensure registration is locked even on resubmissions after a rejection
    if (!user.lockedAt) {
      await tx.user.update({
        where: { id: user.id },
        data: {
          lockedAt: now,
          registrationCode: regId,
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
      },
    });

    if (updated.count !== 1) {
      return null;
    }

    const latestSubmittedAt =
      user.payment.createdAt > user.abstract.submittedAt
        ? user.payment.createdAt
        : user.abstract.submittedAt;

    return {
      to: user.email,
      name: user.name,
      regId,
      abstractTitle: user.abstract.title,
      authorsLine: formatAuthorsWithSuperscripts(
        user.abstract.authors,
        user.abstract.legacyAuthorsText
      ),
      affiliationsLines: formatAffiliationsLines(user.abstract.affiliations),
      keywords: user.abstract.keywords,
      mode: user.abstract.mode,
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
