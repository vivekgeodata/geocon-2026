"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, RefreshCw } from "lucide-react";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SpamNotice } from "@/components/ui/SpamNotice";
import { useToast } from "@/components/ui/ToastProvider";

function VerifyOtpInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [devMailWarning, setDevMailWarning] = useState(
    searchParams.get("devMail") === "1"
  );
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramEmail = searchParams.get("email");
    if (paramEmail) setEmail(paramEmail);
  }, [searchParams]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed");
        showToast(data.error || "Verification failed", "error");
        return;
      }

      showToast("Email verified! Welcome to GEOCON-2026.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email) return;
    setError(null);
    setResending(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "SIGNUP_VERIFY" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to resend OTP");
        showToast(data.error || "Unable to resend OTP", "error");
        if (data.retryAfterSeconds) {
          setCooldown(Number(data.retryAfterSeconds));
        }
        return;
      }

      setCooldown(60);
      if (data.smtpMode === "dev-log") {
        setDevMailWarning(true);
        showToast(
          "SMTP credentials are empty in .env — OTP logged in server terminal instead of email.",
          "info"
        );
      } else {
        setDevMailWarning(false);
        showToast("A fresh 6-digit OTP has been sent to your email.", "success");
      }
    } catch {
      setError("Network error while resending OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-5 sm:px-8 py-5 sm:py-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
            Email Verification
          </p>
          <h1 className="text-2xl font-heading font-extrabold mt-1">Enter 6-Digit OTP</h1>
          <p className="text-xs text-slate-300 mt-1">
            OTP is valid for 10 minutes (max 5 wrong attempts).
          </p>
        </div>
        <BrandLogo variant="geocon" size="xs" surface="dark" className="self-start sm:self-center shrink-0" />
      </div>

      <form onSubmit={handleVerify} className="p-5 sm:p-8 space-y-5">
        {devMailWarning && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm text-amber-950">
            <strong>Local SMTP Not Configured:</strong> <code>SMTP_USER</code> and{" "}
            <code>SMTP_PASS</code> in <code>.env</code> are blank, so no email was
            dispatched. Check your Next.js server terminal for the dev OTP or set a
            Gmail App Password in <code>.env</code>.
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Registered Email
          </label>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@institution.edu"
            className="input-touch"
          />
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-2">
            6-Digit OTP Code
          </label>
          <OtpCodeInput value={otp} onChange={setOtp} autoFocus />
        </div>

        <button
          type="submit"
          disabled={submitting || otp.length !== 6}
          className="btn-touch w-full rounded-full bg-gold text-navy px-6 py-3 text-sm hover:bg-gold-light disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4" /> Verify &amp; Activate Account
            </>
          )}
        </button>

        <SpamNotice />

        <div className="flex items-center justify-between pt-2 border-t border-ice-border text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resending || !email}
            className="btn-touch px-0 min-h-[44px] font-bold text-teal hover:text-navy disabled:text-slate-400"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
          </button>

          <Link href="/login" className="text-slate-500 hover:text-navy font-semibold">
            Back to Login
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="text-navy font-semibold">Loading OTP verifier...</div>}>
      <VerifyOtpInner />
    </Suspense>
  );
}
