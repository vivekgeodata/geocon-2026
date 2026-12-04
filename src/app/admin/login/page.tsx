"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminLoginPage() {
  const router = useRouter();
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
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid administrator credentials");
        showToast(data.error || "Invalid administrator credentials", "error");
        return;
      }

      if (data.mustChangePassword) {
        showToast("Temporary password active. Please set a new password.", "info");
        router.push("/change-password");
        router.refresh();
        return;
      }

      showToast("Administrator session started.", "success");
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error during administrator sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-navy flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        <div className="bg-navy-dark text-white px-5 sm:px-8 py-6 sm:py-7 border-b border-white/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
              <ShieldCheck className="w-4 h-4" />
              Restricted Access
            </div>
            <h1 className="text-2xl font-heading font-extrabold mt-2">
              GEOCON<span className="text-gold">-2026</span> Admin
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Organising Secretariat Portal &middot; Seeded administrator credentials required.
            </p>
          </div>
          <BrandLogo variant="geocon" size="xs" surface="dark" className="self-start sm:self-center shrink-0" />
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@geocon2026.cusat.ac.in"
              className="input-touch"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
                Password
              </label>
              <Link
                href="/forgot-password?from=admin"
                className="text-xs font-semibold text-teal hover:underline"
              >
                Forgot password?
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
                <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
              </>
            ) : (
              "Sign In to Admin Portal"
            )}
          </button>

          <div className="text-center text-xs text-slate-500 pt-2">
            <Link href="/" className="font-semibold text-teal hover:underline">
              &larr; Return to GEOCON-2026 Website
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
