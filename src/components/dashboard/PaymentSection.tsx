"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  QrCode,
  Send,
} from "lucide-react";
import { CATEGORY_LABELS, SITE_CONFIG, type ParticipantCategory } from "@/config/site";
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

export function PaymentSection({
  category,
  expectedFee,
  qrImageUrl,
  paymentInstructions,
  hasAbstract,
  payment,
  onSubmitted,
}: {
  category: string;
  expectedFee: number;
  qrImageUrl: string;
  paymentInstructions?: string;
  hasAbstract: boolean;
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
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        return;
      }

      showToast("Payment details submitted successfully.", "success");
      await onSubmitted();
    } catch {
      setError("Network error while saving payment details.");
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = payment?.status === "APPROVED";
  const isRejected = payment?.status === "REJECTED";
  const isPending = payment?.status === "PENDING";

  return (
    <div
      id="payment-section"
      className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-teal" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
              Registration Fee &amp; Payment Details
            </h2>
            <p className="text-xs text-slate-500">
              Category: {CATEGORY_LABELS[category as ParticipantCategory] || category}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-navy text-white px-5 py-3 text-right">
          <div className="text-[11px] font-heading uppercase tracking-wider text-gold">
            Applicable Fee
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
            {hasAbstract ? "Under Review" : "Payment Details Submitted"}
          </div>
          <p className="text-xs">
            Transaction / UTR ID: <strong className="font-mono">{payment.transactionId}</strong>{" "}
            &middot; Amount: <strong>INR {payment.amount}/-</strong> &middot; Payment Date:{" "}
            <strong>{payment.paidDate.slice(0, 10)}</strong>. You can update these details below
            if needed prior to approval.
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
        {/* Static/Admin-Replaceable QR Display + Official Instructions */}
        <div className="lg:col-span-5 bg-ice-soft rounded-2xl p-6 border border-ice-border space-y-4 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-teal">
            <QrCode className="w-4 h-4" /> Official Payment QR
          </div>
          <div className="mx-auto max-w-[240px] bg-white rounded-2xl p-3 border border-ice-border shadow-sm">
            <img
              src={qrImageUrl || SITE_CONFIG.qrImagePath}
              alt={`${SITE_CONFIG.shortName} Payment QR Code`}
              className="w-full h-auto object-contain rounded-lg"
            />
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-left">
            {paymentInstructions || SITE_CONFIG.defaultImportantDates.paymentInstructions}
          </p>
        </div>

        {/* Transaction Details Form */}
        <div className="lg:col-span-7">
          {isApproved ? (
            <div className="rounded-2xl border border-ice-border bg-ice-soft p-6 text-sm text-slate-700">
              Your payment has been verified and approved by the GEOCON-2026 Organising Committee.
              Use the <strong>Download Acknowledgement PDF</strong> button above to save your
              official registration confirmation.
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
                  placeholder="e.g. 432198765432 (8-30 alphanumeric characters)"
                  className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm font-mono focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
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
                    className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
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
                    aria-label="Amount paid based on category fee"
                    className="w-full rounded-xl border border-ice-border bg-ice-soft px-4 py-2.5 text-sm font-heading font-bold text-navy cursor-not-allowed"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gold-gradient text-navy px-7 py-3 font-heading font-bold text-sm disabled:opacity-60 transition"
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
    </div>
  );
}
