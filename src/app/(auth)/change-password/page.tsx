"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";

function evaluatePassword(pw: string) {
  const checks = [
    { label: "8+ chars", ok: pw.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(pw) },
    { label: "Lowercase", ok: /[a-z]/.test(pw) },
    { label: "Number", ok: /[0-9]/.test(pw) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
  return { checks, score: checks.filter((c) => c.ok).length };
}

export default function ChangePasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [userEmail, setUserEmail] = useState<string>("");
  const [mustChange, setMustChange] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<string>("USER");
  const [checking, setChecking] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => evaluatePassword(newPassword), [newPassword]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.user) {
          router.replace("/login");
          return;
        }
        setUserEmail(data.user.email);
        setMustChange(Boolean(data.user.mustChangePassword));
        setUserRole(data.user.role);
      })
      .finally(() => setChecking(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (strength.score < 5) {
      setError("Please satisfy all password strength requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to change password");
        showToast(data.error || "Unable to change password", "error");
        return;
      }
      showToast("Password changed successfully.", "success");
      router.push(data.redirectTo || (userRole === "USER" ? "/dashboard" : "/admin"));
      router.refresh();
    } catch {
      setError("Network error while changing password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(userRole === "USER" ? "/login" : "/admin/login");
    router.refresh();
  };

  if (checking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-teal" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-6 py-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" />
            Account Security
          </p>
          <h1 className="text-2xl font-heading font-extrabold mt-1">
            {mustChange ? "Set New Password" : "Change Password"}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {mustChange
              ? `A temporary password was issued for ${userEmail}. Choose a new password to continue.`
              : `Update password for ${userEmail}`}
          </p>
        </div>
        <BrandLogo variant="geocon" size="xs" surface="dark" className="self-start shrink-0" />
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            {mustChange ? "Temporary Password *" : "Current Password *"}
          </label>
          <input
            type={showPw ? "text" : "password"}
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="input-touch"
          />
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            New Password *
          </label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
          <div className="mt-2 flex flex-wrap gap-1.5">
            {strength.checks.map((c) => (
              <span
                key={c.label}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  c.ok
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-slate-50 text-slate-500 border-slate-200"
                }`}
              >
                {c.label}
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Confirm New Password *
          </label>
          <input
            type={showPw ? "text" : "password"}
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="input-touch"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-touch w-full rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm font-heading font-bold"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Saving Password...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" /> Update Password
            </>
          )}
        </button>

        <div className="pt-2 border-t border-ice-border flex items-center justify-between text-xs text-slate-500">
          {!mustChange ? (
            <button
              type="button"
              onClick={() => router.push(userRole === "USER" ? "/dashboard" : "/admin")}
              className="font-semibold text-teal hover:underline"
            >
              &larr; Back to {userRole === "USER" ? "Dashboard" : "Admin Console"}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 font-semibold text-navy hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </form>
    </div>
  );
}
