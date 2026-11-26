import React from "react";

export type RegistrationStage =
  | "NOT_SUBMITTED"
  | "ABSTRACT_SUBMITTED"
  | "PAYMENT_PENDING"
  | "PAYMENT_SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

export function deriveRegistrationStage(
  hasAbstract: boolean,
  paymentStatus?: string | null
): RegistrationStage {
  if (paymentStatus === "APPROVED") return "APPROVED";
  if (paymentStatus === "REJECTED") return "REJECTED";
  if (paymentStatus === "PENDING") {
    return hasAbstract ? "UNDER_REVIEW" : "PAYMENT_SUBMITTED";
  }
  if (hasAbstract) return "PAYMENT_PENDING";
  return "NOT_SUBMITTED";
}

const STAGE_STYLES: Record<
  RegistrationStage,
  { label: string; className: string; dotClass: string }
> = {
  NOT_SUBMITTED: {
    label: "Not Submitted",
    className: "bg-slate-100 text-slate-700 border-slate-300",
    dotClass: "bg-slate-400",
  },
  ABSTRACT_SUBMITTED: {
    label: "Abstract Submitted",
    className: "bg-sky-50 text-teal-dark border-teal/30",
    dotClass: "bg-teal",
  },
  PAYMENT_PENDING: {
    label: "Payment Pending",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    dotClass: "bg-amber-500",
  },
  PAYMENT_SUBMITTED: {
    label: "Payment Details Submitted",
    className: "bg-sky-50 text-teal-dark border-teal/40",
    dotClass: "bg-teal",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    className: "bg-yellow-50 text-amber-900 border-gold",
    dotClass: "bg-gold",
  },
  APPROVED: {
    label: "Status: Approved",
    className: "bg-emerald-50 text-emerald-800 border-emerald-400",
    dotClass: "bg-emerald-600",
  },
  REJECTED: {
    label: "Payment Rejected",
    className: "bg-red-50 text-red-800 border-red-400",
    dotClass: "bg-red-600",
  },
};

export function StatusBadge({ stage }: { stage: RegistrationStage }) {
  const cfg = STAGE_STYLES[stage] || STAGE_STYLES.NOT_SUBMITTED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-heading font-bold tracking-wide ${cfg.className}`}
    >
      <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
}
