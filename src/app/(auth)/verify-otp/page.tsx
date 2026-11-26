"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

function VerifyOtpInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [email, setEmail] = useState(searchParams.get("email") || "");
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
        body: JSON.stringify({ email, purpose: "VERIFY_EMAIL" }),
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
      showToast("A fresh 6-digit OTP has been sent to your email.", "success");
    } catch {
      setError("Network error while resending OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-8 py-6">
        <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
          Email Verification
        </p>
        <h1 className="text-2xl font-heading font-extrabold mt-1">Enter 6-Digit OTP</h1>
        <p className="text-xs text-slate-300 mt-1">
          Check your inbox (and spam folder). OTP is valid for 10 minutes (max 5 wrong attempts).
        </p>
      </div>

      <form onSubmit={handleVerify} className="p-8 space-y-5">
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
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@institution.edu"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            6-Digit OTP Code
          </label>
          <input
            type="text"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
            className="w-full rounded-xl border border-ice-border px-4 py-3 text-center font-heading font-extrabold text-2xl tracking-[0.45em] text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || otp.length !== 6}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold text-navy px-6 py-3.5 font-heading font-bold text-sm hover:bg-gold-light disabled:opacity-60 transition"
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

        <div className="flex items-center justify-between pt-2 border-t border-ice-border text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resending || !email}
            className="inline-flex items-center gap-1.5 font-heading font-bold text-teal hover:text-navy disabled:text-slate-400 transition"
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
