"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { StepUpModal } from "@/components/admin/StepUpModal";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { hasPermission, type UserRole } from "@/config/roles";
import { CATEGORY_LABELS, PARTICIPATION_TYPE_META } from "@/config/site";
import { apiFetch } from "@/lib/fetch-client";

interface UserDetailPayload {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    institution: string;
    category: string;
    cityCountry: string;
    role: string;
    participationType: "ABSTRACT" | "DELEGATE" | null;
    adminNote: string | null;
    feeDue: number | null;
    isVerified: boolean;
    disabledAt: string | null;
    mustChangePassword: boolean;
    lastLoginAt: string | null;
    failedLoginAttempts: number;
    lockedUntil: string | null;
    deletedAt: string | null;
    lockedAt: string | null;
    receivedEmailSentAt: string | null;
    registrationCode: string | null;
    tokenVersion: number;
    createdAt: string;
    abstract: { id: string; mode: string; title: string } | null;
    payment: { id: string; status: string; amount: number; transactionId: string } | null;
  };
  cascadeSummary: {
    hasAbstract: boolean;
    hasPayment: boolean;
    otpTokenCount: number;
    resetTokenCount: number;
  };
  recentAudit: Array<{
    id: string;
    adminEmail: string | null;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }>;
}

export function UserDetailClient({
  userId,
  adminRole,
}: {
  userId: string;
  adminRole: UserRole;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [data, setData] = useState<UserDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [institution, setInstitution] = useState("");
  const [category, setCategory] = useState("FACULTY_SCIENTIST");
  const [cityCountry, setCityCountry] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  const [tempPasswordModal, setTempPasswordModal] = useState<string | null>(null);
  const [copiedTemp, setCopiedTemp] = useState(false);

  const [hardDeleteOpen, setHardDeleteOpen] = useState(false);
  const [confirmEmailInput, setConfirmEmailInput] = useState("");
  const [deletingHard, setDeletingHard] = useState(false);

  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpLabel, setStepUpLabel] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const canHardDelete = hasPermission(adminRole, "users:hard_delete");

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setData(null);
        return;
      }
      const payload = (await res.json()) as UserDetailPayload;
      setData(payload);
      setName(payload.user.name);
      setEmail(payload.user.email);
      setPhone(payload.user.phone);
      setInstitution(payload.user.institution);
      setCategory(payload.user.category);
      setCityCountry(payload.user.cityCountry);
      setIsVerified(payload.user.isVerified);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          name,
          email,
          phone,
          institution,
          category,
          cityCountry,
          isVerified,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to save profile changes", "error");
        return;
      }
      showToast(json.message || "User account updated.", "success");
      await loadDetail();
    } catch {
      showToast("Network error saving account.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const runCredentialAction = async (
    action:
      | "SEND_RESET_OTP"
      | "GENERATE_TEMP_PASSWORD"
      | "FORCE_LOGOUT"
      | "DISABLE"
      | "ENABLE"
      | "SOFT_DELETE"
      | "RESTORE",
    label: string
  ) => {
    setActionBusy(action);
    try {
      const res = await apiFetch(
        `/api/admin/users/${encodeURIComponent(userId)}/credentials`,
        {
          method: "POST",
          body: JSON.stringify({ action }),
        }
      );
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(label);
        setPendingRetry(() => () => runCredentialAction(action, label));
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || `Action ${action} failed`, "error");
        return;
      }
      showToast(json.message || "Action completed.", "success");
      if (json.temporaryPassword) {
        setCopiedTemp(false);
        setTempPasswordModal(json.temporaryPassword);
      }
      await loadDetail();
    } catch {
      showToast("Network error running credential action.", "error");
    } finally {
      setActionBusy(null);
    }
  };

  const runHardDelete = async () => {
    if (!data) return;
    setDeletingHard(true);
    try {
      const res = await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
        body: JSON.stringify({ confirmEmail: confirmEmailInput }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Permanent delete ${data.user.email}`);
        setPendingRetry(() => runHardDelete);
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Permanent deletion failed", "error");
        return;
      }
      showToast(json.message || "User permanently deleted.", "success");
      router.push("/admin/users");
      router.refresh();
    } catch {
      showToast("Network error while deleting account.", "error");
    } finally {
      setDeletingHard(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-ice-border p-12 text-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin inline mr-2 text-teal" />
        Loading user account...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-3xl border border-ice-border p-10 text-center space-y-4">
        <p className="font-heading font-bold text-navy text-lg">
          Participant account not found.
        </p>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 rounded-full bg-navy text-white px-5 py-2.5 text-xs font-heading font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Users
        </Link>
      </div>
    );
  }

  const u = data.user;
  const emailWillChange = email.trim().toLowerCase() !== u.email.toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-teal hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to User Directory
          </Link>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
            {u.name}
          </h1>
          <p className="text-sm text-slate-600">
            {u.email}
            {u.registrationCode ? ` · ${u.registrationCode}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {u.isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 font-bold text-amber-800">
              Unverified
            </span>
          )}
          {u.disabledAt && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 font-bold text-red-800">
              <Ban className="w-3.5 h-3.5" /> Disabled
            </span>
          )}
          {u.deletedAt && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 font-bold text-slate-700">
              <Trash2 className="w-3.5 h-3.5" /> Soft-Deleted
            </span>
          )}
          {u.mustChangePassword && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 font-bold text-sky-900">
              Must Change Password
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ice-border pb-3">
            <h2 className="font-heading font-extrabold text-navy text-base">
              Account Details &amp; Email Change
            </h2>
            <span className="text-xs text-slate-500">Token v{u.tokenVersion}</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
              {emailWillChange && (
                <p className="text-[11px] text-amber-700 font-semibold mt-1">
                  Changing email marks account unverified, sends a fresh verification OTP to{" "}
                  {email.trim().toLowerCase()}, and logs out existing sessions.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Mobile / Phone
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm bg-white focus:border-teal focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Institution / Affiliation
              </label>
              <input
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                City / Country
              </label>
              <input
                type="text"
                required
                value={cityCountry}
                onChange={(e) => setCityCountry(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-ice-border">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                disabled={emailWillChange}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal"
              />
              Email verified
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-touch inline-flex items-center gap-2 rounded-full bg-navy text-white px-6 py-2.5 text-xs hover:bg-navy-light disabled:opacity-60"
            >
              {savingProfile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5 text-gold" />
              )}
              Save Account Changes
            </button>
          </div>
        </form>

        {/* Credential & Session Actions */}
        <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4">
          <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-base border-b border-ice-border pb-3">
            <ShieldCheck className="w-5 h-5 text-teal" />
            Credentials &amp; Access Control
          </div>

          <div className="text-xs text-slate-600 space-y-1 bg-ice-soft rounded-xl p-3 border border-ice-border">
            <div>
              <strong>Path:</strong>{" "}
              {u.participationType
                ? PARTICIPATION_TYPE_META[u.participationType].shortLabel
                : "Not selected"}
            </div>
            <div>
              <strong>Last login:</strong>{" "}
              {u.lastLoginAt
                ? new Date(u.lastLoginAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                : "Never"}
            </div>
            <div>
              <strong>Failed login counter:</strong> {u.failedLoginAttempts}
            </div>
            <div>
              <strong>Abstract:</strong> {u.abstract ? u.abstract.mode : "None"} ·{" "}
              <strong>Payment:</strong> {u.payment ? `${u.payment.status} (INR ${u.payment.amount})` : "None"}
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => runCredentialAction("SEND_RESET_OTP", "Send Reset OTP")}
              className="w-full btn-touch justify-start rounded-xl border border-ice-border bg-ice/60 hover:bg-ice px-3.5 py-2.5 text-xs font-bold text-navy"
            >
              <Mail className="w-4 h-4 text-teal shrink-0" />
              Send Password Reset OTP Email
            </button>

            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() =>
                runCredentialAction("GENERATE_TEMP_PASSWORD", "Generate Temporary Password")
              }
              className="w-full btn-touch justify-start rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3.5 py-2.5 text-xs font-bold text-amber-900"
            >
              <KeyRound className="w-4 h-4 text-amber-700 shrink-0" />
              Generate One-Time Temporary Password
            </button>

            <button
              type="button"
              disabled={actionBusy !== null}
              onClick={() => runCredentialAction("FORCE_LOGOUT", "Force Logout All Sessions")}
              className="w-full btn-touch justify-start rounded-xl border border-ice-border bg-white hover:bg-ice-soft px-3.5 py-2.5 text-xs font-bold text-navy"
            >
              <LogOut className="w-4 h-4 text-slate-600 shrink-0" />
              Force Logout Active Sessions
            </button>

            {u.disabledAt ? (
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => runCredentialAction("ENABLE", "Re-enable Account")}
                className="w-full btn-touch justify-start rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-800"
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                Enable Account
              </button>
            ) : (
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => runCredentialAction("DISABLE", "Disable Account")}
                className="w-full btn-touch justify-start rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3.5 py-2.5 text-xs font-bold text-red-700"
              >
                <Ban className="w-4 h-4 shrink-0" />
                Disable Account Login
              </button>
            )}

            {u.deletedAt ? (
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => runCredentialAction("RESTORE", "Restore Soft-Deleted Account")}
                className="w-full btn-touch justify-start rounded-xl border border-teal/40 bg-sky-50 hover:bg-sky-100 px-3.5 py-2.5 text-xs font-bold text-teal-dark"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                Restore Soft-Deleted Account
              </button>
            ) : (
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => runCredentialAction("SOFT_DELETE", "Soft-Delete Account")}
                className="w-full btn-touch justify-start rounded-xl border border-red-300 bg-white hover:bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                Soft-Delete Account (Reversible)
              </button>
            )}

            {canHardDelete && (
              <button
                type="button"
                onClick={() => {
                  setConfirmEmailInput("");
                  setHardDeleteOpen(true);
                }}
                className="w-full btn-touch justify-start rounded-xl bg-red-600 hover:bg-red-700 text-white px-3.5 py-2.5 text-xs font-bold"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Permanent Delete (Super Admin)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Audit History for this User */}
      <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-3">
        <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-base">
          <History className="w-4 h-4 text-teal" /> Recent Audit Events for This Account
        </div>
        {data.recentAudit.length === 0 ? (
          <p className="text-xs text-slate-500">No admin audit actions recorded yet for this account.</p>
        ) : (
          <div className="divide-y divide-ice-border text-xs">
            {data.recentAudit.map((ev) => (
              <div key={ev.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-mono font-bold text-teal mr-2">{ev.action}</span>
                  <span className="text-navy font-semibold">{ev.summary}</span>
                </div>
                <div className="text-slate-500 shrink-0">
                  {ev.adminEmail || "system"} ·{" "}
                  {new Date(ev.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* One-time Temp Password Modal */}
      <Modal
        open={Boolean(tempPasswordModal)}
        onClose={() => setTempPasswordModal(null)}
        title="One-Time Temporary Password"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-900">
            <strong>Shown Once Only:</strong> Share this temporary password securely with{" "}
            <strong>{u.email}</strong>. On next sign-in, they will be required to choose a new password immediately.
          </div>
          <div className="rounded-xl bg-ice-soft border border-ice-border p-4 flex items-center justify-between gap-3">
            <code className="font-mono font-extrabold text-base text-navy break-all">
              {tempPasswordModal}
            </code>
            <button
              type="button"
              onClick={async () => {
                if (!tempPasswordModal) return;
                await navigator.clipboard.writeText(tempPasswordModal);
                setCopiedTemp(true);
              }}
              className="btn-touch rounded-full bg-navy text-white px-3.5 py-2 text-xs shrink-0"
            >
              {copiedTemp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedTemp ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Hard Delete Cascade Modal */}
      <Modal
        open={hardDeleteOpen}
        onClose={() => setHardDeleteOpen(false)}
        title="Permanent Account Deletion"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl bg-red-50 border border-red-300 p-4 text-xs text-red-900 space-y-1.5">
            <p className="font-heading font-bold uppercase">
              Irreversible Database Deletion
            </p>
            <p>
              Deleting <strong>{u.email}</strong> permanently removes:
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              <li>1 User record ({u.registrationCode || "no registration code"})</li>
              <li>{data.cascadeSummary.hasAbstract ? "1 Abstract submission" : "0 Abstracts"}</li>
              <li>{data.cascadeSummary.hasPayment ? "1 Payment verification record" : "0 Payments"}</li>
              <li>
                {data.cascadeSummary.otpTokenCount} OTP tokens &amp;{" "}
                {data.cascadeSummary.resetTokenCount} reset tokens
              </li>
            </ul>
          </div>

          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1.5">
              Type <code className="font-mono text-red-700">{u.email}</code> to confirm:
            </label>
            <input
              type="email"
              value={confirmEmailInput}
              onChange={(e) => setConfirmEmailInput(e.target.value)}
              placeholder={u.email}
              className="w-full rounded-xl border border-red-300 px-3.5 py-2 text-sm focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHardDeleteOpen(false)}
              className="btn-touch rounded-full border border-ice-border px-5 py-2 text-xs text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deletingHard || confirmEmailInput.trim().toLowerCase() !== u.email.toLowerCase()
              }
              onClick={runHardDelete}
              className="btn-touch rounded-full bg-red-600 text-white px-5 py-2 text-xs hover:bg-red-700 disabled:opacity-50"
            >
              {deletingHard ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Permanently Delete"}
            </button>
          </div>
        </div>
      </Modal>

      <StepUpModal
        open={stepUpOpen}
        actionLabel={stepUpLabel}
        onCancel={() => {
          setStepUpOpen(false);
          setPendingRetry(null);
        }}
        onVerified={async () => {
          setStepUpOpen(false);
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
