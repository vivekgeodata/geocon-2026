"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Clock, XCircle } from "lucide-react";
import { StatusBadge, deriveRegistrationStage } from "@/components/ui/StatusBadge";

const CONFETTI_COLORS = ["#00E676", "#00B35A", "#C8962E", "#7CFF6B", "#0F7F8C", "#FFFFFF"];

interface StepDef {
  number: number;
  label: string;
  done: boolean;
  current: boolean;
  rejected: boolean;
}

export function StatusStepper({
  hasAbstract,
  paymentStatus,
  adminRemark,
}: {
  hasAbstract: boolean;
  paymentStatus?: string | null;
  adminRemark?: string | null;
}) {
  const stage = deriveRegistrationStage(hasAbstract, paymentStatus);
  const isApproved = paymentStatus === "APPROVED";
  const isRejected = paymentStatus === "REJECTED";
  const hasPayment = Boolean(paymentStatus);

  // Target percentage: Verified 20%, Abstract 40%, Payment 60%, Under Review 80%, Approved 100%
  let targetPercent = 20;
  if (isApproved) {
    targetPercent = 100;
  } else if (hasAbstract && hasPayment) {
    targetPercent = 80;
  } else if (hasPayment) {
    targetPercent = 60;
  } else if (hasAbstract) {
    targetPercent = 40;
  }

  let statusMessage =
    "Account verified. Please submit your abstract and payment details to complete registration.";
  if (isApproved) {
    statusMessage =
      "Your registration is approved! Download your official confirmation PDF below.";
  } else if (isRejected) {
    statusMessage =
      "Your payment verification was rejected. Please review the committee remark and resubmit your transaction details.";
  } else if (hasAbstract && paymentStatus === "PENDING") {
    statusMessage =
      "Your submission is under review. We'll email you once a decision is made.";
  } else if (!hasAbstract && paymentStatus === "PENDING") {
    statusMessage =
      "Payment details received. Please submit your abstract to move your registration into review.";
  } else if (hasAbstract && !hasPayment) {
    statusMessage =
      "Abstract submitted! Complete your fee payment and enter your transaction ID below.";
  }

  const steps: StepDef[] = [
    {
      number: 1,
      label: "Account Verified",
      done: true,
      current: !hasAbstract && !hasPayment,
      rejected: false,
    },
    {
      number: 2,
      label: "Abstract Submitted",
      done: hasAbstract,
      current: hasAbstract && !hasPayment,
      rejected: false,
    },
    {
      number: 3,
      label: "Payment Details Submitted",
      done: hasPayment && !isRejected,
      current: !hasAbstract && paymentStatus === "PENDING",
      rejected: isRejected && !hasAbstract,
    },
    {
      number: 4,
      label: "Under Review",
      done: isApproved,
      current: hasAbstract && paymentStatus === "PENDING",
      rejected: isRejected && hasAbstract,
    },
    {
      number: 5,
      label: isRejected ? "Needs Correction" : "Approved",
      done: isApproved,
      current: isApproved || isRejected,
      rejected: isRejected,
    },
  ];

  const [barPercent, setBarPercent] = useState(0);
  const [displayPercent, setDisplayPercent] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const confettiPlayedRef = useRef(false);

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setBarPercent(targetPercent);
      setDisplayPercent(targetPercent);
      return;
    }

    const startTimeout = setTimeout(() => {
      setBarPercent(targetPercent);
    }, 60);

    const duration = 1200;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplayPercent(Math.round(eased * targetPercent));
      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);

    if (isApproved && !confettiPlayedRef.current) {
      confettiPlayedRef.current = true;
      setShowConfetti(true);
      const hideTimer = setTimeout(() => setShowConfetti(false), 2000);
      return () => {
        clearTimeout(startTimeout);
        clearTimeout(hideTimer);
        cancelAnimationFrame(frameId);
      };
    }

    return () => {
      clearTimeout(startTimeout);
      cancelAnimationFrame(frameId);
    };
  }, [targetPercent, isApproved]);

  const handleEditAndResubmit = () => {
    const section = document.getElementById("payment-section");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        const input = document.getElementById("transaction-id-input");
        if (input instanceof HTMLInputElement) {
          input.focus();
        }
      }, 450);
    }
  };

  return (
    <div className="relative overflow-hidden bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-card space-y-6">
      {/* One-time Confetti Burst when Approved */}
      {showConfetti && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden z-20"
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="confetti-piece absolute top-2 block rounded-sm"
              style={{
                left: `${4 + ((i * 39) % 92)}%`,
                width: i % 2 === 0 ? "9px" : "7px",
                height: i % 3 === 0 ? "12px" : "8px",
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 6) * 65}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
            Registration Progress
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-navy">
              Application Tracker
            </h2>
            {isApproved ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-4 py-1 text-xs sm:text-sm font-heading font-extrabold tracking-wider uppercase shadow-md">
                <Check className="w-4 h-4 stroke-[3]" /> APPROVED
              </span>
            ) : (
              <StatusBadge stage={stage} />
            )}
          </div>
        </div>

        <div className="flex items-baseline gap-1.5 bg-navy text-white rounded-2xl px-4 py-2 shadow-sm">
          <span
            className={`text-2xl sm:text-3xl font-heading font-extrabold tabular-nums ${
              isRejected ? "text-red-400" : "text-[#00E676]"
            }`}
          >
            {displayPercent}%
          </span>
          <span className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
            Complete
          </span>
        </div>
      </div>

      {/* Wide Animated Progress Bar */}
      <div className="space-y-3">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={targetPercent}
          aria-valuetext={`${targetPercent}% — ${statusMessage}`}
          className="relative w-full h-5 rounded-full bg-[#0B2A4A]/90 overflow-hidden p-0.5 shadow-inner"
        >
          <div
            className="relative h-full rounded-full overflow-hidden transition-[width] duration-[1200ms] ease-out"
            style={{
              width: `${barPercent}%`,
              background: isRejected
                ? "linear-gradient(90deg, #DC2626, #EF4444, #F87171)"
                : "linear-gradient(90deg, #00B35A, #00E676, #7CFF6B)",
              boxShadow: isRejected
                ? "0 0 16px rgba(239, 68, 68, 0.55)"
                : "0 0 16px rgba(0, 230, 118, 0.6)",
            }}
          >
            <div
              aria-hidden="true"
              className="progress-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
          </div>
        </div>

        <p
          className={`text-xs sm:text-sm font-medium ${
            isRejected ? "text-red-700 font-semibold" : "text-slate-600"
          }`}
        >
          {statusMessage}
        </p>
      </div>

      {/* Rejected Alert + Edit and Resubmit Button */}
      {isRejected && (
        <div className="rounded-2xl bg-red-50 border border-red-400 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-red-900">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <div className="font-heading font-bold">Payment Verification Rejected</div>
              <p className="text-xs sm:text-sm">
                <strong>Admin Remark:</strong>{" "}
                {adminRemark || "Please check your transaction details and resubmit."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleEditAndResubmit}
            className="self-start sm:self-center shrink-0 rounded-full bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 text-xs font-heading font-bold uppercase tracking-wider transition shadow-sm"
          >
            Edit and Resubmit
          </button>
        </div>
      )}

      {/* 5 Steps: Vertical on mobile, Horizontal 5-column row on md+ */}
      <div className="flex flex-col md:grid md:grid-cols-5 gap-3 sm:gap-4 pt-1">
        {steps.map((step, idx) => {
          const isStepCompleted = step.done && !step.rejected;
          const isStepActive = step.current && !step.done && !step.rejected;

          const circleClass = step.rejected
            ? "bg-red-600 text-white border-red-600 shadow-md"
            : isStepCompleted
            ? "bg-[#00B35A] text-white border-[#00E676] shadow-sm"
            : isStepActive
            ? "bg-navy text-[#00E676] border-[#00E676] step-pulse-green"
            : "bg-slate-200 text-slate-500 border-slate-300";

          const textClass = step.rejected
            ? "text-red-800"
            : isStepCompleted
            ? "text-navy"
            : isStepActive
            ? "text-navy font-extrabold"
            : "text-slate-400";

          return (
            <div
              key={step.number}
              className="flex md:flex-col items-center md:items-center gap-3.5 md:gap-2.5 md:text-center bg-ice-soft/60 md:bg-transparent rounded-2xl px-4 py-3 md:p-1 border border-ice-border/70 md:border-0"
            >
              <div
                style={{ animationDelay: `${idx * 90}ms` }}
                className={`step-pop w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 font-heading font-extrabold text-xs transition ${circleClass}`}
              >
                {step.rejected ? (
                  <XCircle className="w-5 h-5" />
                ) : isStepCompleted ? (
                  <Check className="w-5 h-5 stroke-[2.8]" />
                ) : isStepActive ? (
                  <Clock className="w-4 h-4" />
                ) : (
                  step.number
                )}
              </div>
              <div className={`text-xs sm:text-[13px] font-heading font-bold leading-snug ${textClass}`}>
                {step.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
