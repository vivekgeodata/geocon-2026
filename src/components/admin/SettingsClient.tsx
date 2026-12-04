"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Info, Landmark, Loader2, Lock, Save } from "lucide-react";
import { isSuperAdminRole, type UserRole } from "@/config/roles";
import { CATEGORY_LABELS, SITE_CONFIG } from "@/config/site";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/fetch-client";

interface SettingsData {
  qrImageUrl: string;
  fees: {
    FACULTY_SCIENTIST: number;
    POST_DOC: number;
    RESEARCH_SCHOLAR: number;
    STUDENT: number;
  };
  deadline: string;
  registrationOpen: boolean;
  registrationDeadline: string | null;
  importantDates: {
    abstractDeadlineLabel: string;
    acceptanceNotification: string;
    registrationDeadline: string;
    conferenceDates: string;
    venueName: string;
    venueAddress: string;
    paymentInstructions: string;
  };
}

function toIstDatetimeLocalValue(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    const fallbackMs = Date.parse(SITE_CONFIG.defaultDeadlineIso);
    return new Date(fallbackMs + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 16);
  }
  const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

function formatIstLabelFromDatetimeLocal(local: string): string | null {
  if (!local) return null;
  const ms = Date.parse(`${local}:00+05:30`);
  if (Number.isNaN(ms)) return null;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(ms));
}

export function SettingsClient({
  initial,
  adminRole = "ADMIN",
}: {
  initial: SettingsData;
  adminRole?: UserRole;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const canEdit = isSuperAdminRole(adminRole);

  const [fees, setFees] = useState(initial.fees);
  const [deadlineLocal, setDeadlineLocal] = useState(
    toIstDatetimeLocalValue(initial.deadline)
  );
  const [registrationOpen, setRegistrationOpen] = useState(initial.registrationOpen);
  const [delegateDeadlineLocal, setDelegateDeadlineLocal] = useState(
    initial.registrationDeadline ? toIstDatetimeLocalValue(initial.registrationDeadline) : ""
  );
  const [importantDates, setImportantDates] = useState(initial.importantDates);
  const [saving, setSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      const deadlineIso = new Date(`${deadlineLocal}:00+05:30`).toISOString();
      const registrationDeadlineIso = delegateDeadlineLocal
        ? new Date(`${delegateDeadlineLocal}:00+05:30`).toISOString()
        : null;

      const res = await apiFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          fees,
          deadline: deadlineIso,
          registrationOpen,
          registrationDeadline: registrationDeadlineIso,
          importantDates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save settings", "error");
        return;
      }
      if (data.settings) {
        setFees(data.settings.fees);
        setDeadlineLocal(toIstDatetimeLocalValue(data.settings.deadline));
        setRegistrationOpen(Boolean(data.settings.registrationOpen));
        setDelegateDeadlineLocal(
          data.settings.registrationDeadline
            ? toIstDatetimeLocalValue(data.settings.registrationDeadline)
            : ""
        );
        setImportantDates(data.settings.importantDates);
      }
      showToast("Settings saved and published across the website.", "success");
      router.refresh();
    } catch {
      showToast("Network error while saving settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveSettings} className="space-y-6">
      {!canEdit && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4 flex items-start gap-3 text-sm text-amber-900">
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-heading font-bold">Read-Only View (Committee Admin)</p>
            <p className="text-xs mt-0.5 text-amber-800">
              Only a Super Admin can modify conference fees, deadlines, delegate availability,
              or venue text. All values below are shown for reference.
            </p>
          </div>
        </div>
      )}

      {/* Bank Payment Details + Fees + Deadlines */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-5">
          <div className="flex items-center gap-2 font-heading font-extrabold text-navy text-lg">
            <Landmark className="w-5 h-5 text-teal" />
            Official Bank Transfer Details
          </div>
          <p className="text-xs text-slate-500">
            Bank transfer details displayed on the registration page and participant dashboard.
            Users pay via NEFT/RTGS/IMPS/UPI and submit their Transaction/UTR ID on the website.
          </p>

          <div className="rounded-2xl bg-ice-soft border border-ice-border p-5 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">Bank Name:</span>
              <span className="font-bold text-navy text-right">
                {SITE_CONFIG.bankDetails.bankName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">Account Name:</span>
              <span className="font-bold text-navy text-right">
                {SITE_CONFIG.bankDetails.accountName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">Account No.:</span>
              <span className="font-mono font-extrabold text-navy text-right">
                {SITE_CONFIG.bankDetails.accountNumber}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">IFSC Code:</span>
              <span className="font-mono font-extrabold text-navy text-right">
                {SITE_CONFIG.bankDetails.ifsc}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
            <strong className="block font-heading uppercase text-[11px] mb-1">
              Authorised Payment Policy
            </strong>
            Only direct bank transfers (NEFT/RTGS/IMPS/UPI) using the bank account above are accepted. No QR code scanning prompt is displayed on public or dashboard pages.
          </div>

          {/* Delegate Registration Controls */}
          <div className="rounded-2xl border border-ice-border bg-ice/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-heading font-bold text-navy text-sm">
                  Register Without Abstract (Delegate Path)
                </h3>
                <p className="text-xs text-slate-600">
                  Control whether participants can register and pay as Delegates without an abstract.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={registrationOpen}
                  onChange={(e) => setRegistrationOpen(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-teal focus:ring-teal"
                />
                <span className="text-xs font-heading font-bold text-navy">
                  {registrationOpen ? "Open" : "Closed"}
                </span>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-heading font-bold text-navy uppercase tracking-wider">
                  Delegate Registration Cutoff (IST, Optional)
                </label>
                {delegateDeadlineLocal && canEdit && (
                  <button
                    type="button"
                    onClick={() => setDelegateDeadlineLocal("")}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    Clear cutoff
                  </button>
                )}
              </div>
              <input
                type="datetime-local"
                disabled={!canEdit}
                value={delegateDeadlineLocal}
                onChange={(e) => setDelegateDeadlineLocal(e.target.value)}
                className="w-full rounded-xl border border-ice-border px-4 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Leave empty for no fixed delegate cutoff, or set a date/time independent of the abstract submission deadline.
              </p>
            </div>
          </div>
        </div>

        {/* Category Fees & Abstract Deadline */}
        <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-5">
          <div className="font-heading font-extrabold text-navy text-lg">
            Category Registration Fees (INR)
          </div>
          <p className="text-xs text-slate-500">
            Fees apply equally to both abstract submitters and non-abstract delegates. Existing submitted payments keep their recorded `feeDue` snapshot.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              Object.keys(CATEGORY_LABELS) as Array<keyof SettingsData["fees"]>
            ).map((key) => (
              <div key={key}>
                <label className="block text-xs font-heading font-bold text-navy mb-1">
                  {CATEGORY_LABELS[key]}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">
                    INR
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    disabled={!canEdit}
                    value={fees[key]}
                    onChange={(e) =>
                      setFees((f) => ({
                        ...f,
                        [key]: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-xl border border-ice-border pl-12 pr-4 py-2 text-sm font-bold text-navy focus:border-teal focus:outline-none disabled:bg-slate-50"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-ice-border space-y-2.5">
            <label className="block text-xs font-heading font-bold text-navy uppercase tracking-wider">
              Hard Abstract Submission Deadline (IST)
            </label>
            <input
              type="datetime-local"
              disabled={!canEdit}
              value={deadlineLocal}
              onChange={(e) => {
                const nextLocal = e.target.value;
                setDeadlineLocal(nextLocal);
                const formatted = formatIstLabelFromDatetimeLocal(nextLocal);
                if (formatted) {
                  setImportantDates((prev) => ({
                    ...prev,
                    abstractDeadlineLabel: formatted,
                  }));
                }
              }}
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
            <div className="rounded-xl bg-ice-soft border border-ice-border p-3 text-xs text-slate-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-teal shrink-0 mt-0.5" />
              <span>
                Enforced server-side on abstract submission APIs. Note: delegates without an abstract use the Delegate Registration toggle and cutoff instead.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Venue & Public Text Block */}
      <div className="bg-white rounded-3xl border border-ice-border p-6 shadow-soft space-y-4">
        <div className="font-heading font-extrabold text-navy text-lg">
          Dates, Venue &amp; Payment Text Labels
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Abstract Submission Label
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.abstractDeadlineLabel}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  abstractDeadlineLabel: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Acceptance Notification
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.acceptanceNotification}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  acceptanceNotification: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Registration Deadline Label
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.registrationDeadline}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  registrationDeadline: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Conference Dates
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.conferenceDates}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  conferenceDates: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Venue Name
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.venueName}
              onChange={(e) =>
                setImportantDates({ ...importantDates, venueName: e.target.value })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Venue Address
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={importantDates.venueAddress}
              onChange={(e) =>
                setImportantDates({ ...importantDates, venueAddress: e.target.value })
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-heading font-bold text-navy mb-1">
            Payment Instructions Text
          </label>
          <textarea
            rows={2}
            disabled={!canEdit}
            value={importantDates.paymentInstructions}
            onChange={(e) =>
              setImportantDates({
                ...importantDates,
                paymentInstructions: e.target.value,
              })
            }
            className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none disabled:bg-slate-50"
          />
        </div>

        {canEdit && (
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-touch inline-flex items-center gap-2 rounded-full bg-navy text-white px-7 py-3 text-sm hover:bg-navy-light disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving Settings...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-gold" />
                  Save &amp; Publish Settings
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
