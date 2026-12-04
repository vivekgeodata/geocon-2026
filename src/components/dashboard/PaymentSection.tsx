"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  SITE_CONFIG,
  type ParticipantCategory,
  type ParticipationTypeValue,
} from "@/config/site";
import { SpamNotice } from "@/components/ui/SpamNotice";
import { useToast } from "@/components/ui/ToastProvider";

interface PaymentRecord {
  id: string;
  amount: number;
  transactionId: string;
  paidDate: string;
  status: string;
  adminRemark: string | null;
  reviewedAt: string | null;
}

function getTodayIstString(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

interface ReceiptModalState {
  registrationCode: string;
  transactionId: string;
  amount: number;
  submittedAt: string;
  hasAbstract: boolean;
  participationType?: ParticipationTypeValue | null;
}

export function PaymentSection({
  registrationCode,
  category,
  participationType,
  delegateAvailability,
  expectedFee,
  paymentInstructions,
  hasAbstract,
  registrationLocked = false,
  payment,
  onSubmitted,
}: {
  registrationCode?: string | null;
  category: string;
  participationType?: ParticipationTypeValue | null;
  delegateAvailability?: { open: boolean; reason?: string };
  expectedFee: number;
  paymentInstructions?: string;
  hasAbstract: boolean;
  registrationLocked?: boolean;
  payment: PaymentRecord | null;
  onSubmitted: () => Promise<void>;
}) {
  const { showToast } = useToast();

  const todayIst = useMemo(() => getTodayIstString(), []);
  const [transactionId, setTransactionId] = useState(payment?.transactionId || "");
  const [paidDate, setPaidDate] = useState(
    payment?.paidDate ? payment.paidDate.slice(0, 10) : todayIst
  );
  const [submitting, setSubmitting] = useState(false);
  const [confirmFinalOpen, setConfirmFinalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptModal, setReceiptModal] = useState<ReceiptModalState | null>(null);

  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryModalBtnRef = useRef<HTMLButtonElement | null>(null);

  const closeModal = () => {
    setReceiptModal(null);
    requestAnimationFrame(() => submitBtnRef.current?.focus());
  };

  useEffect(() => {
    if (!receiptModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    primaryModalBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [receiptModal]);

  const executePaymentSubmit = async () => {
    setError(null);
    const trimmedTx = transactionId.trim();
    setSubmitting(true);
    try {
      const res = await fetch("/api/user/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: trimmedTx,
          paidDate,
          amount: expectedFee,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save payment details");
        showToast(data.error || "Unable to save payment details", "error");
        setConfirmFinalOpen(false);
        return;
      }

      setConfirmFinalOpen(false);
      showToast("Payment details submitted successfully.", "success");
      await onSubmitted();
      setReceiptModal({
        registrationCode: data.registrationCode || registrationCode || "Assigned upon review",
        transactionId: data.payment?.transactionId || trimmedTx,
        amount: data.payment?.amount ?? expectedFee,
        submittedAt: data.submittedAt || new Date().toISOString(),
        hasAbstract: typeof data.hasAbstract === "boolean" ? data.hasAbstract : hasAbstract,
        participationType: data.participationType ?? participationType,
      });
    } catch {
      setError("Network error while saving payment details.");
      setConfirmFinalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || (registrationLocked && !isRejected)) return;
    setError(null);

    const trimmedTx = transactionId.trim();
    if (!/^[A-Za-z0-9]{8,30}$/.test(trimmedTx)) {
      const msg = "Transaction ID must be 8 to 30 alphanumeric characters.";
      setError(msg);
      showToast(msg, "error");
      return;
    }

    if (!paidDate || paidDate > todayIst) {
      const msg = "Payment date cannot be in the future.";
      setError(msg);
      showToast(msg, "error");
      return;
    }

    if (hasAbstract || participationType === "DELEGATE") {
      setConfirmFinalOpen(true);
      return;
    }

    await executePaymentSubmit();
  };

  const isApproved = payment?.status === "APPROVED";
  const isRejected = payment?.status === "REJECTED";
  const isPending = payment?.status === "PENDING";
  const isDelegateClosed =
    participationType === "DELEGATE" &&
    !payment &&
    delegateAvailability &&
    !delegateAvailability.open;
  const isLockedReadOnly = registrationLocked && !isRejected && Boolean(payment);

  return (
    <div
      id="payment-section"
      className="scroll-mt-24 bg-white rounded-3xl p-4 sm:p-8 border border-ice-border shadow-soft space-y-5 sm:space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-teal" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
              Registration Fees &amp; Payment Details
            </h2>
            <p className="text-xs text-slate-500">
              Category: {CATEGORY_LABELS[category as ParticipantCategory] || category}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-navy text-white px-5 py-3 text-right">
          <div className="text-[11px] font-heading uppercase tracking-wider text-gold">
            Applicable Fees
          </div>
          <div className="text-xl font-heading font-extrabold">INR {expectedFee}/-</div>
        </div>
      </div>

      {/* Rejected Banner */}
      {isRejected && (
        <div className="rounded-2xl bg-red-50 border border-red-400 p-4 flex items-start gap-3 text-red-900">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <div className="font-heading font-bold">
              Payment Rejected &mdash; Please Edit &amp; Resubmit
            </div>
            <p>
              <strong>Admin Remark:</strong>{" "}
              {payment.adminRemark || "Please verify your transaction ID and date."}
            </p>
          </div>
        </div>
      )}

      {/* Pending / Under Review Banner */}
      {isPending && (
        <div className="rounded-2xl bg-amber-50 border border-gold p-4 text-sm text-amber-950 space-y-1">
          <div className="font-heading font-bold">
            {hasAbstract || participationType === "DELEGATE"
              ? "Under Review"
              : "Payment Details Submitted"}
          </div>
          <p className="text-xs">
            Transaction / UTR ID: <strong className="font-mono">{payment.transactionId}</strong>{" "}
            &middot; Amount: <strong>INR {payment.amount}/-</strong> &middot; Payment Date:{" "}
            <strong>{payment.paidDate.slice(0, 10)}</strong>.{" "}
            {isLockedReadOnly
              ? "Details are locked for committee review."
              : "You can update these details below until your abstract is submitted."}
          </p>
        </div>
      )}

      {/* Approved Summary */}
      {isApproved && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-400 p-5 flex items-start gap-3 text-emerald-900">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <div className="font-heading font-extrabold text-base">
              Payment Verified &amp; Approved
            </div>
            <p>
              Transaction ID: <strong className="font-mono">{payment.transactionId}</strong>{" "}
              &middot; Amount: <strong>INR {payment.amount}/-</strong> &middot; Paid:{" "}
              {payment.paidDate.slice(0, 10)}
            </p>
            {payment.adminRemark && (
              <p className="text-xs">Admin Note: {payment.adminRemark}</p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Bank Transfer Details + Official Instructions */}
        <div className="lg:col-span-5 bg-ice-soft rounded-2xl p-6 border border-ice-border space-y-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-teal">
            <Landmark className="w-4 h-4" /> Official Bank Payment Details
          </div>
          <div className="bg-navy text-white rounded-2xl p-5 text-left space-y-3 border border-gold/35 shadow-sm">
            <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-gold-light">
              Bank Transfer To
            </div>
            <div className="text-sm text-white font-bold leading-snug">
              {SITE_CONFIG.bankDetails.bankName}
            </div>
            <div className="space-y-2 text-xs sm:text-sm border-t border-white/15 pt-3">
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">Account Name:</span>
                <span className="font-bold text-white text-right">{SITE_CONFIG.bankDetails.accountName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">Account No:</span>
                <span className="font-mono font-bold text-white text-right">{SITE_CONFIG.bankDetails.accountNumber}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-300">IFSC:</span>
                <span className="font-mono font-bold text-gold-light text-right">{SITE_CONFIG.bankDetails.ifsc}</span>
              </div>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-left">
            {paymentInstructions || SITE_CONFIG.defaultImportantDates.paymentInstructions}
          </p>
        </div>

        {/* Transaction Details Form / Locked Summary */}
        <div className="lg:col-span-7">
          {isApproved ? (
            <div className="rounded-2xl border border-ice-border bg-ice-soft p-6 text-sm text-slate-700">
              Your payment has been verified and approved by the GEOCON-2026 Local Organising Committee.
              Use the <strong>Download Acknowledgement PDF</strong> button above to save your
              official registration confirmation.
            </div>
          ) : isLockedReadOnly && payment ? (
            <div className="rounded-2xl border border-ice-border bg-ice-soft p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                  Submitted Payment Summary
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-navy text-gold px-3 py-0.5 text-[11px] font-heading font-bold">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-xl p-4 border border-ice-border">
                <div>
                  <div className="text-slate-400 uppercase font-bold text-[10px]">
                    Transaction / UTR ID
                  </div>
                  <div className="font-mono font-bold text-navy mt-0.5 wrap-anywhere">
                    {payment.transactionId}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase font-bold text-[10px]">Amount Paid</div>
                  <div className="font-heading font-bold text-navy mt-0.5">
                    INR {payment.amount}/-
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase font-bold text-[10px]">Payment Date</div>
                  <div className="font-bold text-navy mt-0.5">{payment.paidDate.slice(0, 10)}</div>
                </div>
              </div>
              <p className="text-xs text-slate-600">{SITE_CONFIG.submissionLockedMessage}</p>
            </div>
          ) : isDelegateClosed ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 space-y-2">
              <div className="font-heading font-bold">Delegate Registration Closed</div>
              <p className="text-xs sm:text-sm">
                {delegateAvailability?.reason || SITE_CONFIG.delegateClosedMessage}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="transaction-id-input"
                  className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5"
                >
                  Transaction / UTR ID *
                </label>
                <input
                  id="transaction-id-input"
                  type="text"
                  required
                  minLength={8}
                  maxLength={30}
                  pattern="[A-Za-z0-9]{8,30}"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. 432198765432"
                  className="input-touch font-mono"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Enter the exact 8–30 character alphanumeric UTR / bank transaction reference.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    max={todayIst}
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="input-touch"
                  />
                </div>
                <div>
                  <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                    Amount Paid (INR) *
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`INR ${expectedFee}/-`}
                    aria-label="Amount paid based on category fees"
                    className="input-touch bg-ice-soft font-heading font-bold text-navy cursor-not-allowed"
                  />
                </div>
              </div>

              <button
                ref={submitBtnRef}
                type="submit"
                disabled={submitting}
                className="btn-touch w-full sm:w-auto rounded-full bg-gold-gradient text-navy px-7 py-3 text-sm disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving Payment Details...
                  </>
                ) : isRejected ? (
                  <>
                    <Send className="w-4 h-4" /> Edit &amp; Resubmit Payment
                  </>
                ) : isPending ? (
                  <>
                    <Send className="w-4 h-4" /> Update Payment Details
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Submit Payment Details
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Confirm Final Submission Dialog (shown when abstract already exists) */}
      {confirmFinalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-dark/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => !submitting && setConfirmFinalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-ice-border shadow-2xl pb-safe"
          >
            <div className="bg-navy text-white px-5 py-4 flex items-center gap-3 border-b-4 border-gold">
              <ShieldAlert className="w-6 h-6 text-gold shrink-0" />
              <h3 id="payment-confirm-title" className="font-heading font-extrabold text-base sm:text-lg">
                Confirm Final Submission
              </h3>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                {participationType === "DELEGATE" && !hasAbstract
                  ? SITE_CONFIG.delegateConfirmWarning
                  : SITE_CONFIG.finalConfirmWarning}
              </p>
              <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Transaction / UTR ID</span>
                  <span className="font-mono font-bold text-navy wrap-anywhere">
                    {transactionId.trim().toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Payment Date</span>
                  <span className="font-bold text-navy">{paidDate}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Amount Paid</span>
                  <span className="font-heading font-bold text-navy">INR {expectedFee}/-</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmFinalOpen(false)}
                  className="btn-touch rounded-full border border-navy/20 text-navy px-4 py-2.5 text-sm hover:bg-ice"
                >
                  Review again
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={executePaymentSubmit}
                  className="btn-touch rounded-full bg-gold-gradient text-navy px-4 py-2.5 text-sm"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Confirm and submit"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Accessible Payment Details Received Modal */}
      {receiptModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-dark/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={closeModal}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-popup-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-ice-border shadow-2xl pb-safe"
          >
            <div className="bg-navy text-white px-5 py-4 flex items-center justify-between gap-3 border-b-4 border-gold">
              <div className="flex items-center gap-3">
                <div className="step-pop w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 id="payment-popup-title" className="font-heading font-extrabold text-base sm:text-lg">
                  Payment details received
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {receiptModal.hasAbstract || receiptModal.participationType === "DELEGATE" ? (
                <>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Thank you! Your registration is now <strong>under review</strong> by the Local
                    Organising Committee. Please wait for approval. Check your dashboard and your
                    email (including the Spam/Junk folder) regularly for further instructions.
                  </p>
                  <SpamNotice />
                </>
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed">
                  Your payment details have been saved. Please{" "}
                  <strong>submit your abstract above</strong> to complete your registration and
                  begin committee review.
                </p>
              )}

              <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Registration ID</span>
                  <span className="font-heading font-bold text-teal">
                    {receiptModal.registrationCode}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Transaction / UTR ID</span>
                  <span className="font-mono font-bold text-navy wrap-anywhere">
                    {receiptModal.transactionId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Amount Paid</span>
                  <span className="font-heading font-bold text-navy">
                    INR {receiptModal.amount}/-
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-semibold">Submitted Time (IST)</span>
                  <span className="font-semibold text-navy">
                    {new Intl.DateTimeFormat("en-IN", {
                      timeZone: "Asia/Kolkata",
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(receiptModal.submittedAt))}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  ref={primaryModalBtnRef}
                  type="button"
                  onClick={() => {
                    closeModal();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="btn-touch rounded-full bg-navy text-white px-4 py-2.5 text-sm hover:bg-navy-light"
                >
                  Go to Dashboard
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-touch rounded-full border border-navy/20 text-navy px-4 py-2.5 text-sm hover:bg-ice"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
