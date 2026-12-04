"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (res.status === 403 && data.code === "UNVERIFIED") {
        showToast("Account not verified yet. Redirecting to OTP verification...", "info");
        router.push(`/verify-otp?email=${encodeURIComponent(data.email || email)}`);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Login failed");
        showToast(data.error || "Login failed", "error");
        return;
      }

      if (data.mustChangePassword) {
        showToast("Temporary password detected. Please set a new password.", "info");
        router.push("/change-password");
        router.refresh();
        return;
      }

      showToast("Welcome back to GEOCON-2026!", "success");
      const nextParam = searchParams.get("next");
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.startsWith("/admin")
          ? nextParam
          : "/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error during login.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-5 sm:px-8 py-5 sm:py-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
            Participant Portal
          </p>
          <h1 className="text-2xl font-heading font-extrabold mt-1">Sign In</h1>
          <p className="text-xs text-slate-300 mt-1">
            Access your registration path, abstract submission, payment details, and status.
          </p>
        </div>
        <BrandLogo variant="geocon" size="xs" surface="dark" className="self-start sm:self-center shrink-0" />
      </div>

      <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-4 sm:space-y-5">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Email Address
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
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-teal hover:underline py-1"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-touch pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label="Toggle password visibility"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-navy"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-touch w-full rounded-full bg-gold text-navy px-6 py-3 text-sm hover:bg-gold-light disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Signing In...
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" /> Sign In
            </>
          )}
        </button>

        <div className="pt-3 border-t border-ice-border flex flex-col gap-2 text-center text-xs text-slate-600">
          <p>
            New participant?{" "}
            <Link href="/register" className="font-bold text-teal hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            Conference Organiser?{" "}
            <Link href="/admin/login" className="font-semibold text-navy hover:underline">
              Administrator Login
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-navy font-semibold">Loading sign in...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
