"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { StepUpModal } from "@/components/admin/StepUpModal";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/fetch-client";

interface DataHealthPayload {
  counts: {
    usersActive: number;
    usersSoftDeleted: number;
    usersDisabled: number;
    usersVerified: number;
    usersUnverified: number;
    admins: number;
    abstracts: number;
    payments: number;
    auditLogs: number;
    expiredOrUsedOtpTokens: number;
    expiredOrUsedResetTokens: number;
    expiredRateLimits: number;
  };
  anomalies: {
    staleUnverifiedCount: number;
    undecidedStaleCount: number;
    abstractPathPaymentsWithoutAbstract: Array<{ id: string; email: string; name: string }>;
    duplicateCaseInsensitiveTxIds: Array<{ transactionId: string; emails: string[] }>;
    amountMismatchCount: number;
    amountMismatches: Array<{ userId: string; email: string; paid: number; expected: number }>;
  };
}

export function DataManagerClient() {
  const { showToast } = useToast();
  const [data, setData] = useState<DataHealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [purgeUnverifiedOpen, setPurgeUnverifiedOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [olderThanDays, setOlderThanDays] = useState(7);

  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpLabel, setStepUpLabel] = useState("");
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const handleDownloadBackup = async (format: "json" | "xlsx") => {
    setBusyAction(`backup-${format}`);
    try {
      const res = await fetch(`/api/admin/backup?format=${format}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
          setStepUpLabel(`Download ${format.toUpperCase()} Full Backup`);
          setPendingAction(() => () => handleDownloadBackup(format));
          setStepUpOpen(true);
          return;
        }
        showToast(json.error || "Backup download failed", "error");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 10);
      a.download =
        format === "xlsx"
          ? `GEOCON-2026-Full-Backup-${stamp}.xlsx`
          : `GEOCON-2026-Backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Backup downloaded (${format.toUpperCase()}).`, "success");
    } catch {
      showToast("Network error downloading backup.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleCleanup = async (
    action: "PURGE_EXPIRED_TOKENS" | "DELETE_STALE_UNVERIFIED",
    label: string
  ) => {
    setBusyAction(action);
    try {
      const res = await apiFetch("/api/admin/data", {
        method: "POST",
        body: JSON.stringify({
          action,
          ...(action === "DELETE_STALE_UNVERIFIED"
            ? { olderThanDays, confirmText }
            : {}),
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(label);
        setPendingAction(() => () => handleCleanup(action, label));
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Cleanup failed", "error");
        return;
      }
      showToast(json.message || "Cleanup completed.", "success");
      setPurgeUnverifiedOpen(false);
      setConfirmText("");
      await fetchHealth();
    } catch {
      showToast("Network error running database cleanup.", "error");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Backup Export Panel */}
      <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-teal">
            <Database className="w-4 h-4" /> Full Sanitized Database Backup
          </div>
          <h2 className="font-heading font-extrabold text-navy text-lg">
            Export All Records Without Secrets
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl">
            Includes all Users, Abstracts, Payments, Site Settings, and Audit Logs. Password
            hashes, OTP hashes, JWT secrets, and reset tokens are strictly omitted. Every export
            requires step-up confirmation and is logged in the Audit Log.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleDownloadBackup("json")}
            className="btn-touch rounded-full border border-ice-border bg-ice hover:bg-ice-border/50 text-navy px-5 py-2.5 text-xs"
          >
            {busyAction === "backup-json" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileJson className="w-4 h-4 text-teal" />
            )}
            Download Backup (.json)
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleDownloadBackup("xlsx")}
            className="btn-touch rounded-full bg-navy text-white hover:bg-navy-light px-5 py-2.5 text-xs"
          >
            {busyAction === "backup-xlsx" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-gold" />
            )}
            <Download className="w-3.5 h-3.5" />
            Download Excel Workbook (.xlsx)
          </button>
        </div>
      </div>

      {/* Live Health Metrics */}
      {loading || !data ? (
        <div className="bg-white rounded-3xl border border-ice-border p-12 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin inline mr-2 text-teal" />
          Inspecting database health...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Active Users", value: data.counts.usersActive },
              { label: "Verified", value: data.counts.usersVerified },
              { label: "Abstracts", value: data.counts.abstracts },
              { label: "Payments", value: data.counts.payments },
              { label: "Admins", value: data.counts.admins },
              { label: "Audit Entries", value: data.counts.auditLogs },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl border border-ice-border p-4 shadow-soft"
              >
                <div className="text-[11px] font-heading font-bold uppercase text-slate-500">
                  {item.label}
                </div>
                <div className="text-2xl font-heading font-extrabold text-navy mt-1">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Anomalies & Consistency */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4">
              <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-base">
                <ShieldCheck className="w-5 h-5 text-teal" /> Integrity &amp; Anomaly Checks
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-ice-soft px-4 py-3 border border-ice-border">
                  <span>Duplicate Case-Insensitive Transaction IDs</span>
                  {data.anomalies.duplicateCaseInsensitiveTxIds.length === 0 ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> None
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-bold text-red-700">
                      <AlertTriangle className="w-4 h-4" />
                      {data.anomalies.duplicateCaseInsensitiveTxIds.length} collisions
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ice-soft px-4 py-3 border border-ice-border">
                  <span>Fee Mismatch Payments</span>
                  <span
                    className={`font-bold ${
                      data.anomalies.amountMismatchCount > 0
                        ? "text-amber-800"
                        : "text-emerald-700"
                    }`}
                  >
                    {data.anomalies.amountMismatchCount} record(s)
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ice-soft px-4 py-3 border border-ice-border">
                  <span>Abstract-Path Payments Missing Abstract</span>
                  <span className="font-bold text-navy">
                    {data.anomalies.abstractPathPaymentsWithoutAbstract.length} record(s)
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ice-soft px-4 py-3 border border-ice-border">
                  <span>Soft-Deleted / Disabled Users</span>
                  <span className="font-bold text-navy">
                    {data.counts.usersSoftDeleted} deleted · {data.counts.usersDisabled} disabled
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ice-soft px-4 py-3 border border-ice-border">
                  <span>Undecided Verified Accounts (&gt;3d)</span>
                  <span className="font-bold text-navy">{data.anomalies.undecidedStaleCount}</span>
                </div>
              </div>
            </div>

            {/* Safe Hygiene Cleanup */}
            <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4">
              <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-base">
                <Sparkles className="w-5 h-5 text-gold-dark" /> Safe Database Maintenance
              </div>

              <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 space-y-3">
                <div>
                  <h3 className="font-heading font-bold text-navy text-sm">
                    Purge Expired OTP, Reset &amp; Rate-Limit Tokens
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pending cleanup: {data.counts.expiredOrUsedOtpTokens} OTP tokens,{" "}
                    {data.counts.expiredOrUsedResetTokens} reset tokens,{" "}
                    {data.counts.expiredRateLimits} expired rate-limit keys.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    handleCleanup("PURGE_EXPIRED_TOKENS", "Purge Expired & Used Security Tokens")
                  }
                  className="btn-touch rounded-full bg-navy text-white px-5 py-2 text-xs hover:bg-navy-light disabled:opacity-60"
                >
                  {busyAction === "PURGE_EXPIRED_TOKENS" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-gold" />
                  )}
                  Purge Expired Tokens
                </button>
              </div>

              <div className="rounded-2xl bg-red-50/70 border border-red-200 p-4 space-y-3">
                <div>
                  <h3 className="font-heading font-bold text-red-900 text-sm">
                    Delete Stale Unverified Accounts (Zero Submissions)
                  </h3>
                  <p className="text-xs text-red-800 mt-0.5">
                    Safely removes unverified signups (&gt;7 days old today:{" "}
                    <strong>{data.anomalies.staleUnverifiedCount}</strong>) that never verified
                    email and have zero abstracts or payments. Requires typed confirmation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmText("");
                    setPurgeUnverifiedOpen(true);
                  }}
                  className="btn-touch rounded-full bg-red-600 text-white px-5 py-2 text-xs hover:bg-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clean Up Stale Unverified Accounts
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Typed Confirm Cleanup Modal */}
      <Modal
        open={purgeUnverifiedOpen}
        onClose={() => setPurgeUnverifiedOpen(false)}
        title="Delete Stale Unverified Accounts"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <p className="text-xs text-slate-600 leading-relaxed">
            Only unverified accounts older than the selected number of days with{" "}
            <strong>zero abstracts and zero payments</strong> will be deleted.
          </p>

          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Minimum Age (Days)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={olderThanDays}
              onChange={(e) => setOlderThanDays(Math.max(1, Number(e.target.value) || 7))}
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Type <code className="font-mono text-red-700">DELETE UNVERIFIED</code> to confirm:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE UNVERIFIED"
              className="w-full rounded-xl border border-red-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPurgeUnverifiedOpen(false)}
              className="btn-touch rounded-full border border-ice-border px-5 py-2 text-xs text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={confirmText !== "DELETE UNVERIFIED" || busyAction !== null}
              onClick={() =>
                handleCleanup("DELETE_STALE_UNVERIFIED", "Delete Stale Unverified Accounts")
              }
              className="btn-touch rounded-full bg-red-600 text-white px-5 py-2 text-xs hover:bg-red-700 disabled:opacity-50"
            >
              Confirm Cleanup
            </button>
          </div>
        </div>
      </Modal>

      <StepUpModal
        open={stepUpOpen}
        actionLabel={stepUpLabel}
        onCancel={() => {
          setStepUpOpen(false);
          setPendingAction(null);
        }}
        onVerified={async () => {
          setStepUpOpen(false);
          const fn = pendingAction;
          setPendingAction(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
