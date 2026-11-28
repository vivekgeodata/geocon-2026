"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Mail, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SpamNotice } from "@/components/ui/SpamNotice";
import { useToast } from "@/components/ui/ToastProvider";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset OTP");
        return;
      }
      setCooldown(60);
      setStep(2);
      showToast("Reset OTP sent if an eligible account exists.", "success");
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email) return;
    setError(null);
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose: "RESET_PASSWORD" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to resend OTP");
      return;
    }
    setCooldown(60);
    showToast("Password reset OTP resent.", "success");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password");
        return;
      }
      showToast("Password reset successfully. Please sign in.", "success");
      router.push("/login");
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-5 sm:px-8 py-5 sm:py-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
            Account Recovery
          </p>
          <h1 className="text-2xl font-heading font-extrabold mt-1">
            {step === 1 ? "Forgot Password" : "Reset Password"}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {step === 1
              ? "Enter your registered email address to receive a 6-digit reset OTP."
              : "Enter the 6-digit OTP from your email along with your new password."}
          </p>
        </div>
        <BrandLogo variant="geocon" size="xs" surface="dark" className="self-start sm:self-center shrink-0" />
      </div>

      <div className="p-5 sm:p-8 space-y-5">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <SpamNotice />

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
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

            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full rounded-full bg-gold text-navy px-6 py-3 text-sm hover:bg-gold-light disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending OTP...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" /> Send Reset OTP
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                6-Digit OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-center font-heading font-bold text-xl tracking-[0.4em] text-navy focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
                className="input-touch"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-touch"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full rounded-full bg-gold text-navy px-6 py-3 text-sm hover:bg-gold-light disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Resetting...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" /> Update Password
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs pt-2">
              <button
                type="button"
                disabled={cooldown > 0}
                onClick={handleResend}
                className="inline-flex items-center gap-1 font-bold text-teal disabled:text-slate-400"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-slate-500 hover:text-navy"
              >
                Change Email
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-xs text-slate-600 pt-2 border-t border-ice-border">
          Remembered your password?{" "}
          <Link href="/login" className="font-bold text-teal hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}
