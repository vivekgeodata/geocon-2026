"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { CATEGORY_LABELS } from "@/data/conference";
import { useToast } from "@/components/ui/ToastProvider";

function evaluatePassword(pw: string) {
  const checks = [
    { label: "8+ chars", ok: pw.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(pw) },
    { label: "Lowercase", ok: /[a-z]/.test(pw) },
    { label: "Number", ok: /[0-9]/.test(pw) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
  const score = checks.filter((c) => c.ok).length;
  return { checks, score };
}

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    institution: "",
    category: "FACULTY_SCIENTIST",
    cityCountry: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => evaluatePassword(form.password), [form.password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (strength.score < 5) {
      setError("Please satisfy all password strength requirements.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        showToast(data.error || "Registration failed", "error");
        return;
      }

      showToast("OTP sent to your email. Please verify your account.", "success");
      router.push(`/verify-otp?email=${encodeURIComponent(data.email || form.email)}`);
    } catch {
      setError("Network error during registration.");
      showToast("Network error during registration.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl bg-white rounded-3xl shadow-card border border-ice-border overflow-hidden">
      <div className="bg-navy text-white px-6 sm:px-8 py-6">
        <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
          GEOCON-2026 Participant Registration
        </p>
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold mt-1">
          Create Your Account
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Register to submit your abstract and complete fee verification.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Dr. Priya Menon"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="priya@university.edu"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 9876543210"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Designation / Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm bg-white focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Institution / Affiliation *
            </label>
            <input
              type="text"
              required
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              placeholder="CUSAT / NCPOR / NIO"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              City / Country *
            </label>
            <input
              type="text"
              required
              value={form.cityCountry}
              onChange={(e) => setForm({ ...form, cityCountry: e.target.value })}
              placeholder="Kochi, India"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Strong password"
                className="w-full rounded-xl border border-ice-border px-4 py-2.5 pr-10 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-2.5 text-slate-400 hover:text-navy"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Confirm Password *
            </label>
            <input
              type={showPw ? "text" : "password"}
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>
        </div>

        {/* Password Strength Indicator */}
        <div className="bg-ice-soft rounded-xl p-3.5 border border-ice-border space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-heading font-bold text-navy flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-teal" />
              Password Strength
            </span>
            <span className="font-bold text-teal">{strength.score}/5 requirements</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((bar) => (
              <div
                key={bar}
                className={`h-1.5 rounded-full transition ${
                  strength.score >= bar
                    ? strength.score === 5
                      ? "bg-emerald-500"
                      : "bg-gold"
                    : "bg-slate-200"
                }`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {strength.checks.map((c) => (
              <span
                key={c.label}
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  c.ok
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-white text-slate-500 border border-slate-200"
                }`}
              >
                {c.ok ? "✓ " : ""}
                {c.label}
              </span>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold text-navy px-6 py-3.5 font-heading font-bold text-sm hover:bg-gold-light disabled:opacity-60 transition"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Creating Account &amp; Sending OTP...
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" /> Register &amp; Send Verification OTP
            </>
          )}
        </button>

        <p className="text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-teal hover:underline">
            Sign in here
          </Link>
        </p>
      </form>
    </div>
  );
}
