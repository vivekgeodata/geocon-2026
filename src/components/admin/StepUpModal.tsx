"use client";

import React, { useState } from "react";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { apiFetch } from "@/lib/fetch-client";

interface StepUpModalProps {
  open: boolean;
  actionLabel?: string;
  onVerified: () => void;
  onCancel: () => void;
}

export function StepUpModal({
  open,
  actionLabel,
  onVerified,
  onCancel,
}: StepUpModalProps) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Please enter your administrator password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/admin/step-up", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Password verification failed.");
        return;
      }
      setPassword("");
      onVerified();
    } catch {
      setError("Network error while verifying password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setPassword("");
        setError("");
        onCancel();
      }}
      title="Confirm Administrator Password"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-teal shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-navy">
              Elevated verification required{actionLabel ? ` for: ${actionLabel}` : ""}
            </p>
            <p className="mt-1">
              For security, re-enter your current administrator password. Once confirmed,
              sensitive actions remain unlocked on this session for 5 minutes.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Administrator Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="password"
              autoFocus
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-ice-border pl-10 pr-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              setPassword("");
              setError("");
              onCancel();
            }}
            className="btn-touch rounded-full border border-ice-border bg-white px-5 py-2.5 text-xs text-navy hover:bg-ice"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-touch rounded-full bg-navy text-white px-6 py-2.5 text-xs hover:bg-navy-light disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                Verifying...
              </>
            ) : (
              "Confirm & Continue"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
