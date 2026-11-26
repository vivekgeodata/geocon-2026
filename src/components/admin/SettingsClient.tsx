"use client";

import React, { useState } from "react";
import { Loader2, QrCode, Save, UploadCloud } from "lucide-react";
import { CATEGORY_LABELS } from "@/data/conference";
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

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "2026-12-05T23:59";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function SettingsClient({ initial }: { initial: SettingsData }) {
  const { showToast } = useToast();

  const [qrImageUrl, setQrImageUrl] = useState(initial.qrImageUrl);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [uploadingQr, setUploadingQr] = useState(false);

  const [fees, setFees] = useState(initial.fees);
  const [deadlineLocal, setDeadlineLocal] = useState(
    toDatetimeLocalValue(initial.deadline)
  );
  const [importantDates, setImportantDates] = useState(initial.importantDates);
  const [saving, setSaving] = useState(false);

  const handleQrUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrFile) {
      showToast("Please select a PNG or JPG QR image.", "error");
      return;
    }

    setUploadingQr(true);
    try {
      const fd = new FormData();
      fd.append("qrImage", qrFile);

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "QR upload failed", "error");
        return;
      }

      setQrImageUrl(data.qrImageUrl);
      setQrFile(null);
      showToast("Payment QR image updated.", "success");
    } catch {
      showToast("Network error uploading QR image.", "error");
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const deadlineIso = new Date(deadlineLocal).toISOString();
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
      showToast("Fees, deadlines, and venue settings saved.", "success");
    } catch {
      showToast("Network error saving settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Payment QR Replacement */}
      <form
        onSubmit={handleQrUpload}
        className="lg:col-span-4 bg-white rounded-3xl p-6 border border-ice-border shadow-soft space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <QrCode className="w-5 h-5 text-teal" />
          <h2 className="text-lg font-heading font-extrabold text-navy">
            Payment QR Image
          </h2>
        </div>

        <div className="bg-ice-soft rounded-2xl p-4 border border-ice-border text-center">
          <img
            src={qrImageUrl || "/payment-qr.png"}
            alt="Current Payment QR Code"
            className="max-h-64 mx-auto object-contain rounded-xl bg-white p-2"
          />
        </div>

        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal/40 bg-ice-soft/70 hover:bg-ice px-4 py-5 cursor-pointer text-center transition">
          <UploadCloud className="w-6 h-6 text-teal mb-1.5" />
          <span className="text-xs font-bold text-navy">
            {qrFile ? qrFile.name : "Choose new PNG / JPG QR code"}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5">Max 5 MB</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => setQrFile(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>

        <button
          type="submit"
          disabled={uploadingQr || !qrFile}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-navy text-white px-5 py-3 font-heading font-bold text-xs uppercase tracking-wider hover:bg-navy-light disabled:opacity-50 transition"
        >
          {uploadingQr ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Uploading QR...
            </>
          ) : (
            "Upload & Replace QR"
          )}
        </button>
      </form>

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
            Controls the live countdown timer, abstract lock enforcement, and Important Dates page.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              Abstract Deadline Timestamp
            </label>
            <input
              type="datetime-local"
              required
              value={deadlineLocal}
              onChange={(e) => setDeadlineLocal(e.target.value)}
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
            />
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
          className="inline-flex items-center gap-2 rounded-full bg-gold text-navy px-7 py-3.5 font-heading font-bold text-sm hover:bg-gold-light disabled:opacity-60 transition"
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
