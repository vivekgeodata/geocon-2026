"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { OtpCodeInput } from "@/components/auth/OtpCodeInput";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SpamNotice } from "@/components/ui/SpamNotice";
import { useToast } from "@/components/ui/ToastProvider";
import { maskEmail } from "@/lib/rate-limit-client";
import { resetPasswordConfirmSchema } from "@/lib/validators";

function PasswordChecklist({
  password,
  confirmPassword,
}: {
  password: string;
  confirmPassword: string;
}) {
  const rules = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "One uppercase letter (A-Z)", ok: /[A-Z]/.test(password) },
    { label: "One lowercase letter (a-z)", ok: /[a-z]/.test(password) },
    { label: "One number (0-9)", ok: /[0-9]/.test(password) },
    { label: "One special character", ok: /[^A-Za-z0-9]/.test(password) },
    {
      label: "Passwords match",
      ok: password.length > 0 && password === confirmPassword,
    },
  ];

  return (
    <div className="rounded-xl bg-ice-soft border border-ice-border p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      {rules.map((r) => (
        <div
          key={r.label}
          className={`flex items-center gap-1.5 text-[11px] font-medium ${
            r.ok ? "text-emerald-700" : "text-slate-500"
          }`}
        >
          <span
            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
              r.ok ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-400"
            }`}
          >
            <Check className="w-2.5 h-2.5" />
          </span>
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  );
}

function ForgotPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const isAdminOrigin = searchParams.get("from") === "admin";
  const defaultBackHref = isAdminOrigin ? "/admin/login" : "/login";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifiedRole, setVerifiedRole] = useState<"USER" | "ADMIN" | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSeconds) {
          setCooldown(Number(data.retryAfterSeconds));
        }
        setError(data.error || "Unable to send verification code");
        return;
      }
      setCooldown(60);
      setOtp("");
      setInfoNotice(
        data.message ||
          "If an account exists for this email, a 6-digit verification code has been sent."
      );
      setStep(2);
    } catch {
      setError("Network error while sending verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email || resending) return;
    setError(null);
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "PASSWORD_RESET" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSeconds) {
          setCooldown(Number(data.retryAfterSeconds));
        }
        setError(data.error || "Unable to resend verification code");
        return;
      }
      setCooldown(60);
      showToast("If eligible, a new 6-digit code has been sent.", "success");
    } catch {
      setError("Network error while resending verification code.");
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid or expired verification code.");
        return;
      }
      setVerifiedRole(data.accountType === "ADMIN" ? "ADMIN" : "USER");
      setStep(3);
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = resetPasswordConfirmSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check your password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update password");
        if (res.status === 401) {
          setStep(1);
          setOtp("");
          setPassword("");
          setConfirmPassword("");
        }
        return;
      }

      showToast("Password updated! Please sign in with your new password.", "success");
      const target =
        data.loginPath ||
        (verifiedRole === "ADMIN" || isAdminOrigin ? "/admin/login" : "/login");
      router.push(target);
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, title: "Email" },
    { num: 2, title: "Verify Code" },
    { num: 3, title: "New Password" },
  ] as const;

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-5 sm:px-8 py-5 sm:py-6 space-y-4">
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
              Account Recovery
            </p>
            <h1 className="text-2xl font-heading font-extrabold mt-1">
              Reset Password
            </h1>
          </div>
          <BrandLogo
            variant="geocon"
            size="xs"
            surface="dark"
            className="self-start sm:self-center shrink-0"
          />
        </div>

        {/* 3-Step Indicator */}
        <div
          aria-label="Reset password steps"
          className="grid grid-cols-3 gap-2 pt-1"
        >
          {stepLabels.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={`rounded-xl px-2.5 py-2 border text-center transition ${
                  active
                    ? "bg-white/15 border-gold text-white"
                    : done
                      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-100"
                      : "bg-white/5 border-white/15 text-slate-300"
                }`}
              >
                <div className="text-[10px] font-heading font-bold uppercase tracking-wider">
                  Step {s.num}
                </div>
                <div className="text-xs font-semibold truncate">{s.title}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-8 space-y-5">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* STEP 1: EMAIL */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Enter your registered email address and we will send you a 6-digit
              verification code.
            </p>

            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5"
              >
                Registered Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="input-touch"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending Code...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" /> Send Verification Code
                </>
              )}
            </button>

            <SpamNotice />
          </form>
        )}

        {/* STEP 2: VERIFY 6-DIGIT CODE */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {infoNotice && (
              <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 text-xs sm:text-sm text-sky-900">
                {infoNotice}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-ice-soft rounded-xl px-3.5 py-2.5 border border-ice-border">
              <span>
                Code sent to <strong className="text-navy">{maskEmail(email)}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError(null);
                  setOtp("");
                }}
                className="font-semibold text-teal hover:underline"
              >
                Change email
              </button>
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-2">
                6-Digit Verification Code
              </label>
              <OtpCodeInput value={otp} onChange={setOtp} autoFocus />

              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                <span>Expires in 10 minutes (max 5 attempts)</span>
                <button
                  type="button"
                  disabled={cooldown > 0 || resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-bold text-teal hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {cooldown > 0 ? `Resend (${cooldown}s)` : "Resend Code"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="btn-touch w-full rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying Code...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Verify Code
                </>
              )}
            </button>

            <SpamNotice />
          </form>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 font-medium">
              Code verified for <strong>{maskEmail(email)}</strong>. Choose a strong new
              password different from your previous one.
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-touch pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle new password visibility"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-navy"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirmPw ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-touch pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-navy"
                >
                  {showConfirmPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <PasswordChecklist
              password={password}
              confirmPassword={confirmPassword}
            />

            <button
              type="submit"
              disabled={submitting}
              className="btn-touch w-full rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Updating Password...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" /> Update Password
                </>
              )}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-slate-500 pt-1">
          <Link
            href={defaultBackHref}
            className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {isAdminOrigin ? "Admin Sign In" : "Participant Sign In"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading...</div>}>
      <ForgotPasswordInner />
    </Suspense>
  );
}
