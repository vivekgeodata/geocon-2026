"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Info, Landmark, Loader2, Save } from "lucide-react";
import { CATEGORY_LABELS, SITE_CONFIG } from "@/config/site";
import { useToast } from "@/components/ui/ToastProvider";

interface SettingsData {
  qrImageUrl: string;
  fees: {
    FACULTY_SCIENTIST: number;
    POST_DOC: number;
    RESEARCH_SCHOLAR: number;
    STUDENT: number;
  };
  deadline: string;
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
  const ms = Date.parse(`${local}:00+05:30`);
  if (Number.isNaN(ms)) return null;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(ms));
}

export function SettingsClient({ initial }: { initial: SettingsData }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [fees, setFees] = useState(initial.fees);
  const [deadlineLocal, setDeadlineLocal] = useState(
    toIstDatetimeLocalValue(initial.deadline)
  );
  const [importantDates, setImportantDates] = useState(initial.importantDates);
  const [saving, setSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const deadlineIso = new Date(`${deadlineLocal}:00+05:30`).toISOString();
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fees,
          deadline: deadlineIso,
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
        setImportantDates(data.settings.importantDates);
      }
      router.refresh();
      showToast("Settings saved and updated across all pages.", "success");
    } catch {
      showToast("Network error saving settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Bank Transfer Details Preview */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-ice-border shadow-soft space-y-5">
        <div className="flex items-center gap-2.5">
          <Landmark className="w-5 h-5 text-teal" />
          <h2 className="text-lg font-heading font-extrabold text-navy">
            Bank Payment Details
          </h2>
        </div>

        <div className="bg-navy text-white rounded-2xl p-5 space-y-3 border border-gold/30">
          <div className="text-xs font-bold text-gold-light uppercase tracking-wider">
            {SITE_CONFIG.bankDetails.bankName}
          </div>
          <div className="space-y-1.5 text-xs border-t border-white/10 pt-2.5">
            <div className="flex justify-between gap-2">
              <span className="text-slate-300">Account Name:</span>
              <span className="font-bold text-white">{SITE_CONFIG.bankDetails.accountName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300">Account No:</span>
              <span className="font-mono font-bold text-white">{SITE_CONFIG.bankDetails.accountNumber}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300">IFSC:</span>
              <span className="font-mono font-bold text-gold-light">{SITE_CONFIG.bankDetails.ifsc}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
          <Info className="w-4 h-4 text-teal shrink-0 mt-0.5" />
          <p>
            Participants pay via bank transfer using these details and submit their Transaction / UTR ID on the dashboard.
          </p>
        </div>
      </div>

      {/* Fees, Deadline & Important Dates Editor */}
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-6"
      >
        <div>
          <h2 className="text-xl font-heading font-extrabold text-navy">
            Registration Fees (INR)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically applied on the Registration Fees page and User Dashboards.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(
            [
              "FACULTY_SCIENTIST",
              "POST_DOC",
              "RESEARCH_SCHOLAR",
              "STUDENT",
            ] as const
          ).map((key) => (
            <div key={key}>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
                {CATEGORY_LABELS[key]}
              </label>
              <input
                type="number"
                min={0}
                required
                value={fees[key]}
                onChange={(e) =>
                  setFees({ ...fees, [key]: Number(e.target.value || 0) })
                }
                className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
              />
            </div>
          ))}
        </div>

        <hr className="border-ice-border" />

        <div>
          <h2 className="text-xl font-heading font-extrabold text-navy">
            Deadlines, Important Dates &amp; Venue
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Controls the live countdown timer, abstract lock enforcement (IST), and Important Dates page.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Abstract Deadline Timestamp (IST)
            </label>
            <input
              type="datetime-local"
              required
              value={deadlineLocal}
              onChange={(e) => {
                const nextVal = e.target.value;
                setDeadlineLocal(nextVal);
                const formatted = formatIstLabelFromDatetimeLocal(nextVal);
                if (formatted) {
                  setImportantDates((prev) => ({
                    ...prev,
                    abstractDeadlineLabel: formatted,
                  }));
                }
              }}
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Changing this automatically updates the display label &amp; countdown.
            </p>
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Abstract Deadline Display Label
            </label>
            <input
              type="text"
              required
              value={importantDates.abstractDeadlineLabel}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  abstractDeadlineLabel: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Acceptance Notification Date
            </label>
            <input
              type="text"
              required
              value={importantDates.acceptanceNotification}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  acceptanceNotification: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Registration Deadline Label
            </label>
            <input
              type="text"
              required
              value={importantDates.registrationDeadline}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  registrationDeadline: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Conference Dates
            </label>
            <input
              type="text"
              required
              value={importantDates.conferenceDates}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  conferenceDates: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Venue Name
            </label>
            <input
              type="text"
              required
              value={importantDates.venueName}
              onChange={(e) =>
                setImportantDates({
                  ...importantDates,
                  venueName: e.target.value,
                })
              }
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Venue Address
          </label>
          <textarea
            rows={2}
            required
            value={importantDates.venueAddress}
            onChange={(e) =>
              setImportantDates({
                ...importantDates,
                venueAddress: e.target.value,
              })
            }
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Dashboard Payment Instructions
          </label>
          <textarea
            rows={3}
            required
            value={importantDates.paymentInstructions}
            onChange={(e) =>
              setImportantDates({
                ...importantDates,
                paymentInstructions: e.target.value,
              })
            }
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-gold-gradient text-navy px-7 py-3.5 font-heading font-bold text-sm disabled:opacity-60 transition"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Saving Settings...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Save All Settings
            </>
          )}
        </button>
      </form>
    </div>
  );
}
