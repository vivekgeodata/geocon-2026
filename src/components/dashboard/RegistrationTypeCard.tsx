"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import {
  PARTICIPATION_TYPE_META,
  SITE_CONFIG,
  type ParticipationTypeValue,
} from "@/config/site";

export function RegistrationTypeCard({
  participationType,
  hasAbstract,
  locked,
  delegateAvailability,
  expectedFee,
  preferredTypeHint,
  onSelected,
}: {
  participationType: ParticipationTypeValue | null;
  hasAbstract: boolean;
  locked: boolean;
  delegateAvailability: { open: boolean; reason?: string };
  expectedFee: number;
  preferredTypeHint?: ParticipationTypeValue | null;
  onSelected: () => Promise<void>;
}) {
  const [saving, setSaving] = useState<ParticipationTypeValue | null>(null);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChoose = async (choice: ParticipationTypeValue) => {
    setError(null);
    setSaving(choice);
    try {
      const res = await fetch("/api/user/registration-type", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participationType: choice }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to save participation choice");
        return;
      }
      setChanging(false);
      await onSelected();
    } catch {
      setError("Network error while saving participation choice.");
    } finally {
      setSaving(null);
    }
  };

  if (participationType && !changing) {
    const meta = PARTICIPATION_TYPE_META[participationType];
    return (
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-ice-border shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center shrink-0">
            {participationType === "ABSTRACT" ? (
              <FileText className="w-5 h-5 text-teal" />
            ) : (
              <UserCheck className="w-5 h-5 text-teal" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-teal">
                Selected Registration Path
              </span>
              <span className="rounded-full bg-navy text-gold px-2.5 py-0.5 text-[10px] font-heading font-bold">
                {meta.shortLabel}
              </span>
            </div>
            <p className="text-sm sm:text-base font-heading font-extrabold text-navy mt-0.5">
              {meta.label}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Category fee: <strong>INR {expectedFee}/-</strong> &middot; {SITE_CONFIG.feesSameNote}
            </p>
          </div>
        </div>

        {!locked && !hasAbstract && (
          <button
            type="button"
            onClick={() => setChanging(true)}
            className="btn-touch self-start sm:self-center rounded-full border border-navy/20 px-4 py-2 text-xs font-heading font-bold text-navy hover:bg-ice whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>Change Path</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <section className="bg-white rounded-3xl p-5 sm:p-8 border-2 border-teal/30 shadow-card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-teal">
            Step 1 · Participation Type
          </p>
          <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-navy mt-1">
            Choose How You Would Like to Participate
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {SITE_CONFIG.feesSameNote} Applicable category fee:{" "}
            <strong className="text-navy">INR {expectedFee}/-</strong>.
          </p>
        </div>

        {changing && (
          <button
            type="button"
            onClick={() => setChanging(false)}
            className="btn-touch rounded-full border border-ice-border px-4 py-2 text-xs font-semibold text-navy hover:bg-ice"
          >
            Cancel Change
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Card A: Submit Abstract & Register */}
        <div
          className={`rounded-3xl p-5 sm:p-6 border-2 flex flex-col justify-between gap-4 transition ${
            preferredTypeHint === "ABSTRACT"
              ? "border-teal bg-ice-soft shadow-soft"
              : "border-ice-border bg-ice-soft/60 hover:border-teal/50"
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-11 h-11 rounded-2xl bg-navy text-gold flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <span className="rounded-full bg-teal/10 text-teal border border-teal/30 px-3 py-0.5 text-[11px] font-heading font-bold">
                Oral / Poster
              </span>
            </div>
            <h3 className="text-lg font-heading font-extrabold text-navy">
              {PARTICIPATION_TYPE_META.ABSTRACT.label}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {PARTICIPATION_TYPE_META.ABSTRACT.description}
            </p>
          </div>

          <button
            type="button"
            disabled={saving !== null}
            onClick={() => handleChoose("ABSTRACT")}
            className="btn-touch w-full rounded-full bg-navy text-white px-5 py-3 text-xs sm:text-sm font-heading font-bold hover:bg-navy-light whitespace-nowrap"
          >
            {saving === "ABSTRACT" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Choice...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-gold shrink-0" />
                <span>Choose Submit Abstract</span>
              </>
            )}
          </button>
        </div>

        {/* Card B: Register Without Abstract */}
        <div
          className={`rounded-3xl p-5 sm:p-6 border-2 flex flex-col justify-between gap-4 transition ${
            !delegateAvailability.open
              ? "border-slate-200 bg-slate-50 opacity-85"
              : preferredTypeHint === "DELEGATE"
                ? "border-teal bg-ice-soft shadow-soft"
                : "border-ice-border bg-ice-soft/60 hover:border-teal/50"
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-11 h-11 rounded-2xl bg-teal text-white flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <span className="rounded-full bg-amber-50 text-amber-900 border border-gold/50 px-3 py-0.5 text-[11px] font-heading font-bold">
                INR {expectedFee}/- (Same Fee)
              </span>
            </div>
            <h3 className="text-lg font-heading font-extrabold text-navy">
              {PARTICIPATION_TYPE_META.DELEGATE.label}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {PARTICIPATION_TYPE_META.DELEGATE.description}
            </p>
            {!delegateAvailability.open && delegateAvailability.reason && (
              <p className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">
                {delegateAvailability.reason}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={saving !== null || !delegateAvailability.open}
            onClick={() => handleChoose("DELEGATE")}
            className="btn-touch w-full rounded-full bg-gold-gradient text-navy px-5 py-3 text-xs sm:text-sm font-heading font-bold disabled:opacity-50 whitespace-nowrap"
          >
            {saving === "DELEGATE" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Choice...
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4 shrink-0" />
                <span>Choose Register Without Abstract</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
