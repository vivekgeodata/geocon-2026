import { generateRegistrationCode } from "./crypto";
import { sendSubmissionReceivedEmail } from "./email";
import { prisma } from "./prisma";

/**
 * Sends the single "Submission Received" email exactly once when BOTH
 * abstract and payment details exist on the user's registration record.
 * Uses an atomic check-and-set inside a Prisma transaction to prevent duplicates
 * under concurrent requests, and clears receivedEmailSentAt if sending fails.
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

    if (!user || user.receivedEmailSentAt || !user.abstract || !user.payment) {
      return null;
    }

    const regId = user.registrationCode || generateRegistrationCode(user.id);
    const updated = await tx.user.updateMany({
      where: {
        id: user.id,
        receivedEmailSentAt: null,
      },
      data: {
        receivedEmailSentAt: new Date(),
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
