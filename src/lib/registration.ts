import { SITE_CONFIG, type ParticipationTypeValue } from "@/config/site";

export interface LockEvaluationInput {
  participationType?: ParticipationTypeValue | null;
  lockedAt?: Date | string | null;
  hasAbstract: boolean;
  paymentStatus?: string | null;
}

/**
 * Unified server/client lock rule:
 * - APPROVED always locks.
 * - Explicit `lockedAt` locks unless payment was REJECTED (rejection clears lockedAt).
 * - DELEGATE registrations lock once payment details are submitted (non-REJECTED).
 * - ABSTRACT registrations lock once BOTH abstract and non-REJECTED payment exist.
 */
export function isRegistrationLocked(input: LockEvaluationInput): boolean {
  if (input.paymentStatus === "APPROVED") return true;
  if (input.lockedAt) return true;
  const hasActivePayment = Boolean(input.paymentStatus) && input.paymentStatus !== "REJECTED";
  if (input.participationType === "DELEGATE" && !input.hasAbstract) {
    return hasActivePayment;
  }
  return input.hasAbstract && hasActivePayment;
}

export function getLockedMessageForType(
  participationType?: ParticipationTypeValue | null,
  hasAbstract = false
): string {
  if (participationType === "DELEGATE" && !hasAbstract) {
    return SITE_CONFIG.delegateLockedMessage;
  }
  return SITE_CONFIG.submissionLockedMessage;
}
