"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Check,
  Copy,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { StepUpModal } from "@/components/admin/StepUpModal";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { ROLE_LABELS, type UserRole } from "@/config/roles";
import { apiFetch } from "@/lib/fetch-client";

interface AdminRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
  disabledAt: string | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  tokenVersion: number;
  createdAt: string;
}

export function AdminsClient({ currentAdminId }: { currentAdminId: string }) {
  const { showToast } = useToast();
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createRole, setCreateRole] = useState<"ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [creating, setCreating] = useState(false);

  const [tempPassword, setTempPassword] = useState<{
    email: string;
    password: string;
  } | null>(null);
  const [copiedTemp, setCopiedTemp] = useState(false);

  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpLabel, setStepUpLabel] = useState("");
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/admins", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAdmins(data.admins || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiFetch("/api/admin/admins", {
        method: "POST",
        body: JSON.stringify({
          name: createName,
          email: createEmail,
          role: createRole,
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Create ${createRole} account`);
        setPendingAction(() => async () => {
          await handleCreate(e);
        });
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Unable to create administrator account", "error");
        return;
      }
      showToast(json.message || "Administrator account created.", "success");
      if (json.temporaryPassword && json.admin?.email) {
        setCopiedTemp(false);
        setTempPassword({ email: json.admin.email, password: json.temporaryPassword });
      }
      setCreateName("");
      setCreateEmail("");
      setCreateRole("ADMIN");
      await fetchAdmins();
    } catch {
      showToast("Network error while creating admin account.", "error");
    } finally {
      setCreating(false);
    }
  };

  const runManageAction = async (
    target: AdminRow,
    action: "SET_ROLE" | "DISABLE" | "ENABLE" | "GENERATE_TEMP_PASSWORD" | "FORCE_LOGOUT",
    label: string,
    role?: "ADMIN" | "SUPER_ADMIN"
  ) => {
    try {
      const res = await apiFetch(`/api/admin/admins/${encodeURIComponent(target.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ action, ...(role ? { role } : {}) }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(label);
        setPendingAction(() => () => runManageAction(target, action, label, role));
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Action failed", "error");
        return;
      }
      showToast(json.message || "Updated administrator.", "success");
      if (json.temporaryPassword) {
        setCopiedTemp(false);
        setTempPassword({ email: target.email, password: json.temporaryPassword });
      }
      await fetchAdmins();
    } catch {
      showToast("Network error updating administrator.", "error");
    }
  };

  const runDeleteAdmin = async (target: AdminRow) => {
    try {
      const res = await apiFetch(`/api/admin/admins/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Delete admin ${target.email}`);
        setPendingAction(() => () => runDeleteAdmin(target));
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Unable to delete admin account", "error");
        return;
      }
      showToast(json.message || "Administrator deleted.", "success");
      await fetchAdmins();
    } catch {
      showToast("Network error deleting administrator.", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Admin Card */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4"
      >
        <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-base">
          <Plus className="w-5 h-5 text-teal" /> Create Administrator Account
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="Dr. Committee Member"
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={createEmail}
              onChange={(e) => setCreateEmail(e.target.value)}
              placeholder="committee@cusat.ac.in"
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Role
            </label>
            <select
              value={createRole}
              onChange={(e) => setCreateRole(e.target.value as "ADMIN" | "SUPER_ADMIN")}
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm bg-white focus:border-teal focus:outline-none"
            >
              <option value="ADMIN">Committee Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="btn-touch h-10 rounded-full bg-navy text-white px-5 text-xs hover:bg-navy-light disabled:opacity-60"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Admin"}
          </button>
        </div>
      </form>

      {/* Admin Table */}
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ice-soft border-b border-ice-border text-[11px] font-heading font-bold uppercase tracking-wider text-navy">
              <tr>
                <th className="px-5 py-3.5">Administrator</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">State &amp; Last Login</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
                    Loading administrators...
                  </td>
                </tr>
              ) : (
                admins.map((a) => {
                  const isSelf = a.id === currentAdminId;
                  return (
                    <tr key={a.id} className="hover:bg-ice-soft/60">
                      <td className="px-5 py-4">
                        <div className="font-heading font-bold text-navy">
                          {a.name}{" "}
                          {isSelf && (
                            <span className="ml-1 rounded-full bg-teal/15 text-teal px-2 py-0.5 text-[10px]">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{a.email}</div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                            a.role === "SUPER_ADMIN"
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : "bg-sky-50 text-navy border border-sky-200"
                          }`}
                        >
                          {a.role === "SUPER_ADMIN" ? (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5 text-teal" />
                          )}
                          {ROLE_LABELS[a.role as UserRole]}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs space-y-1">
                        <div className="flex flex-wrap gap-1.5">
                          {a.disabledAt ? (
                            <span className="rounded-full bg-red-100 text-red-800 px-2 py-0.5 font-semibold">
                              Disabled
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 font-semibold">
                              Active
                            </span>
                          )}
                          {a.mustChangePassword && (
                            <span className="rounded-full bg-sky-100 text-sky-900 px-2 py-0.5 font-semibold">
                              Temp PW Pending
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500">
                          Last login:{" "}
                          {a.lastLoginAt
                            ? new Date(a.lastLoginAt).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                              })
                            : "Never"}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() =>
                                runManageAction(
                                  a,
                                  "SET_ROLE",
                                  `Change role for ${a.email}`,
                                  a.role === "SUPER_ADMIN" ? "ADMIN" : "SUPER_ADMIN"
                                )
                              }
                              className="rounded-full border border-ice-border bg-white hover:bg-ice px-3 py-1 text-xs font-semibold text-navy"
                            >
                              {a.role === "SUPER_ADMIN" ? "Make Committee Admin" : "Promote Super Admin"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              runManageAction(
                                a,
                                "GENERATE_TEMP_PASSWORD",
                                `Temporary password for ${a.email}`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 hover:bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900"
                          >
                            <KeyRound className="w-3 h-3" /> Temp PW
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runManageAction(a, "FORCE_LOGOUT", `Force logout ${a.email}`)
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-ice-border hover:bg-ice px-3 py-1 text-xs font-semibold text-navy"
                          >
                            <LogOut className="w-3 h-3" /> Kick
                          </button>
                          {!isSelf &&
                            (a.disabledAt ? (
                              <button
                                type="button"
                                onClick={() =>
                                  runManageAction(a, "ENABLE", `Enable ${a.email}`)
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-300 px-3 py-1 text-xs font-semibold text-emerald-700"
                              >
                                <UserCheck className="w-3 h-3" /> Enable
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  runManageAction(a, "DISABLE", `Disable ${a.email}`)
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-xs font-semibold text-red-700"
                              >
                                <Ban className="w-3 h-3" /> Disable
                              </button>
                            ))}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => runDeleteAdmin(a)}
                              className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white px-3 py-1 text-xs font-semibold hover:bg-red-700"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(tempPassword)}
        onClose={() => setTempPassword(null)}
        title="One-Time Administrator Temporary Password"
        maxWidthClass="max-w-md"
      >
        {tempPassword && (
          <div className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-900">
              <strong>Shown Once Only:</strong> Share this password securely with{" "}
              <strong>{tempPassword.email}</strong>. First login requires changing it immediately.
            </div>
            <div className="rounded-xl bg-ice-soft border border-ice-border p-4 flex items-center justify-between gap-3">
              <code className="font-mono font-extrabold text-base text-navy break-all">
                {tempPassword.password}
              </code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(tempPassword.password);
                  setCopiedTemp(true);
                }}
                className="btn-touch rounded-full bg-navy text-white px-3.5 py-2 text-xs shrink-0"
              >
                {copiedTemp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedTemp ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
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
