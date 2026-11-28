"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SpamNotice } from "@/components/ui/SpamNotice";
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
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleOtpDigit = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const chars = otp.padEnd(6, " ").split("");
      chars[index] = " ";
      setOtp(chars.join("").replace(/\s+$/g, "").replace(/\s/g, ""));
      return;
    }
    if (cleaned.length > 1) {
      const nextOtp = cleaned.slice(0, 6);
      setOtp(nextOtp);
      const focusIdx = Math.min(5, nextOtp.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const chars = Array.from({ length: 6 }, (_, i) => otp[i] || "");
    chars[index] = cleaned;
    setOtp(chars.join(""));
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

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
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`OTP digit ${idx + 1}`}
                value={otp[idx] || ""}
                onChange={(e) => handleOtpDigit(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  if (pasted) {
                    e.preventDefault();
                    setOtp(pasted);
                    otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
                  }
                }}
                className="h-12 sm:h-14 w-full rounded-xl border border-ice-border text-center font-heading font-extrabold text-xl sm:text-2xl text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              />
            ))}
          </div>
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
