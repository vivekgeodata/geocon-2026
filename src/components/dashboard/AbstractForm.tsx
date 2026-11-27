"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Loader2, Lock } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { countWords } from "@/lib/validators";
import { useToast } from "@/components/ui/ToastProvider";

interface AbstractRecord {
  id: string;
  title: string;
  authors: string;
  presentingEmail: string;
  mode: string;
  body: string;
  wordCount: number;
  submittedAt: string;
  updatedAt: string;
}

export function AbstractForm({
  initialAbstract,
  defaultEmail,
  deadlinePassed,
  isApproved,
  onSaved,
}: {
  initialAbstract: AbstractRecord | null;
  defaultEmail: string;
  deadlinePassed: boolean;
  isApproved: boolean;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const locked = deadlinePassed || isApproved;

  const [form, setForm] = useState({
    title: initialAbstract?.title || "",
    authors: initialAbstract?.authors || "",
    presentingEmail: initialAbstract?.presentingEmail || defaultEmail,
    mode: initialAbstract?.mode || "ORAL",
    body: initialAbstract?.body || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { target: wordTarget, warnAbove: wordWarnAbove, hardLimit: wordHardLimit } =
    SITE_CONFIG.abstractWordGuidelines;

  const wordCount = useMemo(() => countWords(form.body), [form.body]);
  const overSoftLimit = wordCount > wordWarnAbove;
  const overHardLimit = wordCount > wordHardLimit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setError(null);

    if (overHardLimit) {
      setError(`Abstract exceeds the hard limit of ${wordHardLimit} words (target ~${wordTarget} words).`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/user/abstract", {
        method: initialAbstract ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save abstract");
        showToast(data.error || "Unable to save abstract", "error");
        return;
      }

      showToast(data.message || "Abstract saved successfully!", "success");
      await onSaved();
    } catch {
      setError("Network error while saving abstract.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center">
            <FileText className="w-5 h-5 text-teal" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
              Abstract Submission
            </h2>
            <p className="text-xs text-slate-500">
              Accepted exclusively via this website portal (other formats are not accepted).
              Target ~{wordTarget} words; editable until deadline or approval.
            </p>
          </div>
        </div>

        {initialAbstract && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-300 px-3 py-1 text-xs font-heading font-bold text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Submitted ({initialAbstract.wordCount} words)
          </span>
        )}
      </div>

      {locked && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            {isApproved
              ? "Your registration is approved, so the submitted abstract is now locked."
              : "The abstract submission deadline has passed; editing is closed."}
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            1. Title *
          </label>
          <input
            type="text"
            required
            disabled={locked}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Holocene Paleoceanography of the Southeastern Arabian Sea..."
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>

        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            2. Authors and Affiliations *
          </label>
          <textarea
            rows={2}
            required
            disabled={locked}
            value={form.authors}
            onChange={(e) => setForm({ ...form, authors: e.target.value })}
            placeholder="A. Sharma (1), B. Nair (2) — (1) Dept. of Marine Geology and Geophysics, CUSAT; (2) NCPOR, Goa"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              3. Presenting Author&apos;s Email ID *
            </label>
            <input
              type="email"
              required
              disabled={locked}
              value={form.presentingEmail}
              onChange={(e) => setForm({ ...form, presentingEmail: e.target.value })}
              className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm disabled:bg-slate-50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              4. Preferred Mode of Presentation *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["ORAL", "POSTER"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={locked}
                  onClick={() => setForm({ ...form, mode: m })}
                  className={`min-h-[44px] rounded-xl border py-2.5 text-sm font-heading font-bold transition ${
                    form.mode === m
                      ? "bg-navy text-white border-navy"
                      : "bg-ice-soft text-navy border-ice-border hover:bg-ice"
                  } disabled:opacity-70`}
                >
                  {m === "ORAL" ? "Oral" : "Poster"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
              5. Abstract Text (~{wordTarget} words) *
            </label>
            <span
              className={`text-xs font-heading font-bold px-2.5 py-0.5 rounded-full ${
                overHardLimit
                  ? "bg-red-100 text-red-700"
                  : overSoftLimit
                  ? "bg-amber-100 text-amber-800"
                  : "bg-ice text-teal"
              }`}
            >
              {wordCount} words {overSoftLimit ? `(Recommended ~${wordTarget})` : ""}
            </span>
          </div>
          <textarea
            rows={8}
            required
            disabled={locked}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder={`Enter your abstract text (~${wordTarget} words)...`}
            className="w-full min-h-[220px] rounded-xl border border-ice-border px-4 py-3 text-base sm:text-sm leading-relaxed disabled:bg-slate-50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />

          {overSoftLimit && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {overHardLimit
                ? `Your abstract exceeds ${wordHardLimit} words. Please trim it closer to ${wordTarget} words to save.`
                : `Warning: Your abstract exceeds ${wordWarnAbove} words (brochure guideline is ~${wordTarget} words).`}
            </p>
          )}
        </div>

        {!locked && (
          <button
            type="submit"
            disabled={submitting || overHardLimit}
            className="btn-touch w-full sm:w-auto rounded-full bg-gold text-navy px-7 py-3 text-sm hover:bg-gold-light disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Abstract...
              </>
            ) : initialAbstract ? (
              "Update Abstract"
            ) : (
              "Submit Abstract"
            )}
          </button>
        )}
      </form>
    </div>
  );
}
