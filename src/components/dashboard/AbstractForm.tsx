"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { countWords } from "@/lib/validators";
import {
  type AbstractAffiliation,
  type AbstractAuthor,
  formatAuthorsWithSuperscripts,
  normalizeAffiliations,
  normalizeAuthors,
} from "@/lib/abstract-format";
import { useToast } from "@/components/ui/ToastProvider";

export interface AbstractRecord {
  id: string;
  title: string;
  authors: unknown;
  affiliations: unknown;
  keywords: string[];
  legacyAuthorsText?: string | null;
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
  defaultName,
  defaultInstitution,
  deadlinePassed,
  isApproved,
  registrationLocked,
  hasActivePayment,
  onSaved,
}: {
  initialAbstract: AbstractRecord | null;
  defaultEmail: string;
  defaultName?: string;
  defaultInstitution?: string;
  deadlinePassed: boolean;
  isApproved: boolean;
  registrationLocked: boolean;
  hasActivePayment: boolean;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const locked = registrationLocked || isApproved || (!initialAbstract && deadlinePassed);

  const initialAuthors = useMemo(() => {
    const parsed = normalizeAuthors(initialAbstract?.authors);
    if (parsed.length > 0) return parsed;
    return [
      {
        name: defaultName || "",
        affiliationIds: [1],
        isPresenting: true,
      },
    ];
  }, [initialAbstract, defaultName]);

  const initialAffiliations = useMemo(() => {
    const parsed = normalizeAffiliations(initialAbstract?.affiliations);
    if (parsed.length > 0) return parsed;
    return [{ id: 1, text: defaultInstitution || "" }];
  }, [initialAbstract, defaultInstitution]);

  const [title, setTitle] = useState(initialAbstract?.title || "");
  const [authors, setAuthors] = useState<AbstractAuthor[]>(initialAuthors);
  const [affiliations, setAffiliations] = useState<AbstractAffiliation[]>(initialAffiliations);
  const [keywords, setKeywords] = useState<string[]>(initialAbstract?.keywords || []);
  const [keywordInput, setKeywordInput] = useState("");
  const [presentingEmail, setPresentingEmail] = useState(
    initialAbstract?.presentingEmail || defaultEmail
  );
  const [mode, setMode] = useState<"ORAL" | "POSTER">(
    initialAbstract?.mode === "POSTER" ? "POSTER" : "ORAL"
  );
  const [body, setBody] = useState(initialAbstract?.body || "");

  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { target: wordTarget, warnAbove: wordWarnAbove, hardLimit: wordHardLimit } =
    SITE_CONFIG.abstractWordGuidelines;

  const wordCount = useMemo(() => countWords(body), [body]);
  const overSoftLimit = wordCount > wordWarnAbove;
  const overHardLimit = wordCount > wordHardLimit;

  const liveFormattedAuthors = useMemo(() => {
    const nonEmpty = authors.filter((a) => a.name.trim());
    if (nonEmpty.length === 0) return initialAbstract?.legacyAuthorsText || "";
    return formatAuthorsWithSuperscripts(nonEmpty);
  }, [authors, initialAbstract]);

  const addAffiliation = () => {
    if (affiliations.length >= 15) return;
    const nextId = affiliations.length + 1;
    setAffiliations([...affiliations, { id: nextId, text: "" }]);
  };

  const updateAffiliationText = (idx: number, text: string) => {
    setAffiliations((prev) => prev.map((a, i) => (i === idx ? { ...a, text } : a)));
  };

  const removeAffiliation = (idToRemove: number) => {
    if (affiliations.length <= 1) return;
    const filtered = affiliations
      .filter((a) => a.id !== idToRemove)
      .map((a, idx) => ({ id: idx + 1, text: a.text, oldId: a.id }));

    const idMap = new Map<number, number>();
    filtered.forEach((f) => idMap.set(f.oldId, f.id));

    setAffiliations(filtered.map(({ id, text }) => ({ id, text })));
    setAuthors((prev) =>
      prev.map((auth) => {
        const mapped = auth.affiliationIds
          .map((oid) => idMap.get(oid))
          .filter((n): n is number => typeof n === "number");
        return {
          ...auth,
          affiliationIds: mapped.length > 0 ? mapped : [1],
        };
      })
    );
  };

  const addAuthor = () => {
    if (authors.length >= 25) return;
    setAuthors([
      ...authors,
      {
        name: "",
        affiliationIds: [affiliations[0]?.id || 1],
        isPresenting: false,
      },
    ]);
  };

  const removeAuthor = (idx: number) => {
    if (authors.length <= 1) return;
    const next = authors.filter((_, i) => i !== idx);
    if (!next.some((a) => a.isPresenting) && next[0]) {
      next[0] = { ...next[0], isPresenting: true };
    }
    setAuthors(next);
  };

  const moveAuthor = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= authors.length) return;
    const copy = [...authors];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    setAuthors(copy);
  };

  const toggleAuthorAffiliation = (authorIdx: number, affId: number) => {
    setAuthors((prev) =>
      prev.map((auth, idx) => {
        if (idx !== authorIdx) return auth;
        const exists = auth.affiliationIds.includes(affId);
        if (exists && auth.affiliationIds.length <= 1) {
          return auth; // Every author needs at least one affiliation
        }
        const nextIds = exists
          ? auth.affiliationIds.filter((id) => id !== affId)
          : [...auth.affiliationIds, affId].sort((a, b) => a - b);
        return { ...auth, affiliationIds: nextIds };
      })
    );
  };

  const setPresentingAuthor = (authorIdx: number) => {
    setAuthors((prev) =>
      prev.map((auth, idx) => ({ ...auth, isPresenting: idx === authorIdx }))
    );
  };

  const commitKeywordInput = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = [...keywords];
    for (const p of parts) {
      if (merged.length >= 6) break;
      if (!merged.some((k) => k.toLowerCase() === p.toLowerCase())) {
        merged.push(p);
      }
    }
    setKeywords(merged);
    setKeywordInput("");
  };

  const removeKeyword = (idx: number) => {
    setKeywords((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateBeforeSubmit = (): boolean => {
    setError(null);
    if (title.trim().length < 5) {
      setError("Abstract title must be at least 5 characters.");
      return false;
    }
    if (affiliations.some((a) => a.text.trim().length < 4)) {
      setError("Please complete all affiliation lines (at least 4 characters each).");
      return false;
    }
    if (authors.some((a) => a.name.trim().length < 2 || a.affiliationIds.length === 0)) {
      setError("Every author needs a name and at least one linked affiliation.");
      return false;
    }
    if (authors.filter((a) => a.isPresenting).length !== 1) {
      setError("Exactly one presenting author must be selected.");
      return false;
    }
    if (keywords.length < 3 || keywords.length > 6) {
      setError("Please add between 3 and 6 keywords (press Enter or comma after each).");
      return false;
    }
    if (countWords(body) < 10 || body.trim().length < 50) {
      setError("Abstract text is too short (please enter a complete abstract).");
      return false;
    }
    if (overHardLimit) {
      setError(
        `Abstract exceeds the hard limit of ${wordHardLimit} words (target ~${wordTarget} words).`
      );
      return false;
    }
    return true;
  };

  const submitAbstractToServer = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        authors: authors.map((a) => ({
          name: a.name.trim(),
          affiliationIds: a.affiliationIds,
          isPresenting: a.isPresenting,
        })),
        affiliations: affiliations.map((a, idx) => ({
          id: idx + 1,
          text: a.text.trim(),
        })),
        keywords,
        presentingEmail: presentingEmail.trim(),
        mode,
        body: body.trim(),
      };

      const res = await fetch("/api/user/abstract", {
        method: initialAbstract ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save abstract");
        showToast(data.error || "Unable to save abstract", "error");
        return;
      }

      setConfirmOpen(false);
      showToast(
        data.lockedAt
          ? "Submission locked! Our team will reach you shortly."
          : data.message || "Abstract saved successfully!",
        "success"
      );
      await onSaved();
    } catch {
      setError("Network error while saving abstract.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked || submitting) return;
    if (!validateBeforeSubmit()) return;

    // Completing the abstract while payment already exists finalises & locks registration
    if (hasActivePayment) {
      setConfirmOpen(true);
      return;
    }
    await submitAbstractToServer();
  };

  if (locked && initialAbstract) {
    const parsedAuthors = normalizeAuthors(initialAbstract.authors);
    const parsedAffiliations = normalizeAffiliations(initialAbstract.affiliations);

    return (
      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-ice-border shadow-soft space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-teal" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
                Submitted Abstract (Locked)
              </h2>
              <p className="text-xs text-slate-500">
                {initialAbstract.mode} &middot; {initialAbstract.wordCount} words
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-gold px-3 py-1 text-xs font-heading font-bold">
            <Lock className="w-3.5 h-3.5" /> Read-Only Summary
          </span>
        </div>

        <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 sm:p-6 space-y-4">
          <h3 className="font-heading font-extrabold text-navy text-base sm:text-lg text-center uppercase">
            {initialAbstract.title}
          </h3>
          <div className="text-center text-sm font-bold text-navy">
            {formatAuthorsWithSuperscripts(parsedAuthors, initialAbstract.legacyAuthorsText)}
          </div>
          {parsedAffiliations.length > 0 && (
            <div className="text-center text-xs sm:text-sm text-slate-700 space-y-0.5">
              {parsedAffiliations.map((aff) => (
                <div key={aff.id}>
                  <sup>{aff.id}</sup> {aff.text}
                </div>
              ))}
            </div>
          )}
          <div className="text-center text-xs sm:text-sm italic text-blue-700 underline wrap-anywhere">
            *Email: {initialAbstract.presentingEmail}
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap pt-2 border-t border-ice-border">
            {initialAbstract.body}
          </p>
          {initialAbstract.keywords?.length > 0 && (
            <p className="text-xs sm:text-sm italic text-slate-700">
              <strong className="font-bold not-italic">Keywords:</strong>{" "}
              {initialAbstract.keywords.join(", ")}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-8 border border-ice-border shadow-soft space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-teal" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
              Abstract Submission
            </h2>
            <p className="text-xs text-slate-500">
              Accepted exclusively via this website portal (other formats are not accepted).
              Target ~{wordTarget} words.
            </p>
          </div>
        </div>

        {initialAbstract && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-300 px-3 py-1 text-xs font-heading font-bold text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Saved ({initialAbstract.wordCount} words)
          </span>
        )}
      </div>

      {locked && !initialAbstract && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-center gap-2.5">
          <Lock className="w-4 h-4 shrink-0" />
          <span>The abstract submission deadline has passed; new submissions are closed.</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-6">
        {/* 1. Title */}
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            1. Abstract Title *
          </label>
          <input
            type="text"
            required
            disabled={locked}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter the full title of your abstract"
            className="input-touch disabled:bg-slate-50"
          />
        </div>

        {/* 2. Affiliations Repeater (numbered 1, 2, 3...) */}
        <div className="space-y-3 rounded-2xl bg-ice-soft/70 p-4 border border-ice-border">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                2. Affiliations (Auto-numbered 1, 2, 3...) *
              </h3>
              <p className="text-[11px] text-slate-500">
                Include department, institution, and city/country for each unique affiliation.
              </p>
            </div>
            {!locked && (
              <button
                type="button"
                onClick={addAffiliation}
                className="btn-touch rounded-full bg-white border border-ice-border px-3.5 py-1.5 text-xs text-navy hover:bg-ice shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-teal" /> Add Affiliation
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {affiliations.map((aff, idx) => (
              <div key={aff.id} className="flex items-center gap-2.5">
                <span className="w-8 h-11 rounded-xl bg-navy text-gold font-heading font-extrabold text-xs flex items-center justify-center shrink-0">
                  {aff.id}
                </span>
                <input
                  type="text"
                  required
                  disabled={locked}
                  value={aff.text}
                  onChange={(e) => updateAffiliationText(idx, e.target.value)}
                  placeholder="Department, Institution, City - PIN / Country"
                  className="input-touch bg-white disabled:bg-slate-50"
                />
                {!locked && affiliations.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAffiliation(aff.id)}
                    aria-label={`Remove affiliation ${aff.id}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 3. Authors Repeater */}
        <div className="space-y-3 rounded-2xl bg-ice-soft/70 p-4 border border-ice-border">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                3. Authors (Ordered) &amp; Presenting Author *
              </h3>
              <p className="text-[11px] text-slate-500">
                Link each author to their affiliation number(s) and pick exactly one presenting
                author (*).
              </p>
            </div>
            {!locked && (
              <button
                type="button"
                onClick={addAuthor}
                className="btn-touch rounded-full bg-white border border-ice-border px-3.5 py-1.5 text-xs text-navy hover:bg-ice shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-teal" /> Add Author
              </button>
            )}
          </div>

          <div className="space-y-3">
            {authors.map((author, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-3.5 sm:p-4 border border-ice-border space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="text"
                    required
                    disabled={locked}
                    value={author.name}
                    onChange={(e) =>
                      setAuthors((prev) =>
                        prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                      )
                    }
                    placeholder={`Author ${idx + 1} full name (e.g. Sreekala P.P)`}
                    className="input-touch flex-1"
                  />

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <label className="min-h-[44px] inline-flex items-center gap-2 px-3 rounded-xl border border-ice-border bg-ice-soft cursor-pointer text-xs font-heading font-bold text-navy">
                      <input
                        type="radio"
                        name="presenting-author"
                        checked={author.isPresenting}
                        disabled={locked}
                        onChange={() => setPresentingAuthor(idx)}
                        className="accent-teal w-4 h-4"
                      />
                      Presenting*
                    </label>

                    {!locked && authors.length > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveAuthor(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move author up"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-ice-border text-navy disabled:opacity-35 hover:bg-ice"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveAuthor(idx, 1)}
                          disabled={idx === authors.length - 1}
                          aria-label="Move author down"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-ice-border text-navy disabled:opacity-35 hover:bg-ice"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAuthor(idx)}
                          aria-label="Remove author"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-heading font-bold uppercase text-slate-500">
                    Affiliations:
                  </span>
                  {affiliations.map((aff) => {
                    const checked = author.affiliationIds.includes(aff.id);
                    return (
                      <button
                        key={aff.id}
                        type="button"
                        disabled={locked}
                        onClick={() => toggleAuthorAffiliation(idx, aff.id)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-heading font-bold border transition ${
                          checked
                            ? "bg-navy text-gold border-navy"
                            : "bg-ice-soft text-slate-600 border-ice-border hover:bg-ice"
                        }`}
                      >
                        {checked ? "✓ " : ""}#{aff.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live PDF Heading Preview */}
        <div className="rounded-2xl bg-white border-2 border-dashed border-teal/40 p-4 sm:p-5 space-y-2 text-center font-serif">
          <div className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-teal mb-2">
            Live Abstract Volume Preview
          </div>
          <div className="text-sm sm:text-base font-bold uppercase text-navy">
            {title.trim() || "YOUR ABSTRACT TITLE WILL APPEAR IN UPPERCASE"}
          </div>
          <div className="text-xs sm:text-sm font-bold text-slate-900">
            {liveFormattedAuthors || "Author Name¹*"}
          </div>
          <div className="text-xs text-slate-700 space-y-0.5">
            {affiliations.map((aff) => (
              <div key={aff.id}>
                <sup>{aff.id}</sup>
                {aff.text.trim() || "Affiliation line"}
              </div>
            ))}
          </div>
          <div className="text-xs italic text-blue-700 underline wrap-anywhere">
            *Email: {presentingEmail || defaultEmail}
          </div>
          {keywords.length > 0 && (
            <div className="text-xs italic text-slate-700 pt-1">
              <strong className="not-italic font-bold">Keywords:</strong> {keywords.join(", ")}
            </div>
          )}
        </div>

        {/* 4. Email & Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              4. Presenting Author&apos;s Email ID *
            </label>
            <input
              type="email"
              required
              disabled={locked}
              value={presentingEmail}
              onChange={(e) => setPresentingEmail(e.target.value)}
              className="input-touch disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
              5. Preferred Mode of Presentation *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["ORAL", "POSTER"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={locked}
                  onClick={() => setMode(m)}
                  className={`min-h-[44px] rounded-xl border py-2.5 text-sm font-heading font-bold transition ${
                    mode === m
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

        {/* 6. Keywords (3 to 6) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
              6. Keywords (3 to 6 keywords, press Enter or comma) *
            </label>
            <span className="text-xs font-bold text-teal">{keywords.length}/6</span>
          </div>
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {keywords.map((kw, idx) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ice border border-ice-border px-3 py-1.5 text-xs font-semibold text-navy"
                >
                  {kw}
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => removeKeyword(idx)}
                      aria-label={`Remove keyword ${kw}`}
                      className="text-slate-500 hover:text-red-600 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
          {!locked && keywords.length < 6 && (
            <div className="flex gap-2">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.includes(",")) {
                    commitKeywordInput(v);
                  } else {
                    setKeywordInput(v);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitKeywordInput(keywordInput);
                  }
                }}
                placeholder="Type keyword and press Enter"
                className="input-touch flex-1"
              />
              <button
                type="button"
                onClick={() => commitKeywordInput(keywordInput)}
                className="btn-touch rounded-xl bg-navy text-white px-4 text-xs"
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* 7. Abstract Body */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
              7. Abstract Text (~{wordTarget} words) *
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
            value={body}
            onChange={(e) => setBody(e.target.value)}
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

      {/* Final Submission Lock Confirmation Modal (when payment already exists) */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-dark/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="abstract-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-ice-border shadow-2xl pb-safe"
          >
            <div className="bg-navy text-white px-5 py-4 flex items-center gap-3 border-b-4 border-gold">
              <ShieldAlert className="w-6 h-6 text-gold shrink-0" />
              <h3 id="abstract-confirm-title" className="font-heading font-extrabold text-base sm:text-lg">
                Confirm Final Submission
              </h3>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                {SITE_CONFIG.finalConfirmWarning}
              </p>
              <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 text-xs space-y-1.5">
                <div>
                  <strong className="text-navy">Title:</strong> {title}
                </div>
                <div>
                  <strong className="text-navy">Authors:</strong>{" "}
                  {liveFormattedAuthors}
                </div>
                <div>
                  <strong className="text-navy">Keywords:</strong> {keywords.join(", ")}
                </div>
                <div>
                  <strong className="text-navy">Mode &amp; Length:</strong> {mode} &middot;{" "}
                  {wordCount} words
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  disabled={submitting}
                  className="btn-touch rounded-full border border-navy/20 text-navy px-4 py-2.5 text-sm hover:bg-ice"
                >
                  Review again
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={submitAbstractToServer}
                  className="btn-touch rounded-full bg-gold text-navy px-4 py-2.5 text-sm hover:bg-gold-light"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Confirm and submit"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
